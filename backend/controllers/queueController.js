// controllers/queueController.js
// Handles all operations for Enterprise Multi-Branch Queue Management with Socket.IO Real-Time Automation

const con = require("../models/db");
const amsMailer = require("../services/amsMailerService");
const { emitToBranch, emitToTracker, emitToBarber } = require("../socketHandler");

// Generate reference number in format: BRB-YYYY-NNNN
const generateReferenceNumber = async () => {
  try {
    const year = new Date().getFullYear();
    const [result] = await con.promise().query(
      `SELECT reference_number FROM service_bookings 
       WHERE reference_number LIKE ? 
       ORDER BY id DESC LIMIT 1`,
      [`BRB-${year}-%`]
    );
    
    let sequence = 1;
    if (result.length > 0 && result[0].reference_number) {
      const lastRef = result[0].reference_number;
      const lastSeq = parseInt(lastRef.split('-')[2]) || 0;
      sequence = lastSeq + 1;
    }
    
    const seqStr = sequence.toString().padStart(4, '0');
    return `BRB-${year}-${seqStr}`;
  } catch (error) {
    console.error("Error generating reference number:", error);
    return `BRB-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
  }
};

// 1. Get all queues (filtered by branch, barber, status, date)
const getQueues = async (req, res) => {
  try {
    const { queue_status, barber_id, branch_id, date } = req.query;
    
    let query = `
      SELECT q.*, 
             sb.customer_name, 
             sb.customer_phone as phone_number, 
             sb.customer_email,
             s.service_name, 
             s.duration_minutes,
             s.price as price,
             sb.appointment_date, 
             sb.appointment_time, 
             e.name as barber_name,
             b.branch_name,
             b.branch_code,
             b.city as branch_city
      FROM queues q
      JOIN service_bookings sb ON q.booking_id = sb.id
      JOIN services s ON sb.service_id = s.id
      LEFT JOIN employees e ON sb.barber_id = e.employee_id
      LEFT JOIN branches b ON q.branch_id = b.id
      WHERE 1=1
    `;
    const params = [];
    
    if (branch_id && branch_id !== 'all') {
      query += " AND q.branch_id = ?";
      params.push(Number(branch_id));
    }

    if (queue_status) {
      query += " AND q.queue_status = ?";
      params.push(queue_status);
    }
    
    if (barber_id) {
      query += " AND sb.barber_id = ?";
      params.push(barber_id);
    }
    
    if (date) {
      query += " AND sb.appointment_date = ?";
      params.push(date);
    }
    
    query += " ORDER BY q.queue_position ASC, q.created_at ASC";
    
    const [queues] = await con.promise().query(query, params);
    
    return res.status(200).json({
      success: true,
      count: queues.length,
      data: queues
    });
  } catch (error) {
    console.error("Error fetching queues:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch queues",
      error: error.message
    });
  }
};

// 2. Get queue by reference number (Public customer tracking)
const getQueueByReference = async (req, res) => {
  try {
    const { reference_number } = req.params;
    
    const [queues] = await con.promise().query(
      `SELECT q.id as queue_id, 
              q.booking_id, 
              q.branch_id,
              sb.reference_number, 
              IFNULL(q.queue_position, 0) as queue_position, 
              IFNULL(q.estimated_wait_time, 0) as estimated_wait_time, 
              IFNULL(q.queue_status, 'not_started') as queue_status,
              sb.customer_name, 
              sb.customer_phone as phone_number, 
              s.service_name, 
              s.duration_minutes,
              sb.appointment_date, 
              sb.appointment_time, 
              e.name as barber_name,
              sb.approval_status, 
              sb.queue_status as booking_queue_status, 
              s.price as price,
              b.branch_name,
              b.branch_code,
              b.address as branch_address,
              b.phone as branch_phone
       FROM service_bookings sb
       LEFT JOIN queues q ON q.booking_id = sb.id
       JOIN services s ON sb.service_id = s.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       LEFT JOIN branches b ON sb.branch_id = b.id
       WHERE sb.reference_number = ?`,
      [reference_number]
    );
    
    if (queues.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Booking / Queue entry not found for this reference number"
      });
    }

    const currentTicket = queues[0];
    
    // Calculate how many customers are ahead in this specific branch and barber queue
    let customersAhead = 0;
    if (currentTicket.queue_position > 1 && currentTicket.queue_status === 'queued') {
      const [aheadCount] = await con.promise().query(
        `SELECT COUNT(*) as count FROM queues 
         WHERE branch_id = ? AND queue_status = 'queued' AND queue_position < ?`,
        [currentTicket.branch_id || 1, currentTicket.queue_position]
      );
      customersAhead = aheadCount[0]?.count || 0;
    }

    return res.status(200).json({
      success: true,
      data: {
        ...currentTicket,
        customers_ahead: customersAhead
      }
    });
  } catch (error) {
    console.error("Error fetching queue by reference:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch queue information",
      error: error.message
    });
  }
};

// 3. Create queue entry for booking
const createQueueEntry = async (req, res) => {
  try {
    const { booking_id } = req.params;
    
    const [bookings] = await con.promise().query(
      `SELECT sb.*, s.service_name, s.price as price, s.duration_minutes, sc.category_name, 
              sb.customer_name, sb.customer_phone as phone_number,
              e.name as barber_name
       FROM service_bookings sb
       JOIN services s ON sb.service_id = s.id
       LEFT JOIN service_categories sc ON s.category_id = sc.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       WHERE sb.id = ?`,
      [booking_id]
    );
    
    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      });
    }
    
    const booking = bookings[0];
    const branch_id = booking.branch_id || 1;
    const reference_number = booking.reference_number || await generateReferenceNumber();
    
    // Queue position is calculated per branch for current date
    const [positionResult] = await con.promise().query(
      `SELECT IFNULL(MAX(queue_position), 0) as max_position 
       FROM queues 
       WHERE branch_id = ? AND DATE(created_at) = CURDATE()`,
      [branch_id]
    );
    const queue_position = positionResult[0].max_position + 1;
    const duration = Number(booking.duration_minutes || 30);
    const estimated_wait_time = (queue_position - 1) * duration;
    
    const [result] = await con.promise().query(
      `INSERT INTO queues 
       (booking_id, branch_id, reference_number, queue_position, estimated_wait_time, queue_status, created_at)
       VALUES (?, ?, ?, ?, 'queued', NOW())`,
      [booking_id, branch_id, reference_number, queue_position, estimated_wait_time]
    );
    
    await con.promise().query(
      `UPDATE service_bookings 
       SET approval_status = 'approved', queue_status = 'queued', reference_number = ?
       WHERE id = ?`,
      [reference_number, booking_id]
    );
    
    const [newQueue] = await con.promise().query(
      `SELECT q.*, sb.customer_name, sb.customer_phone as phone_number, s.service_name, 
              sb.appointment_date, sb.appointment_time, e.name as barber_name,
              b.branch_name, b.branch_code
       FROM queues q
       JOIN service_bookings sb ON q.booking_id = sb.id
       JOIN services s ON sb.service_id = s.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       LEFT JOIN branches b ON q.branch_id = b.id
       WHERE q.id = ?`,
      [result.insertId]
    );

    // Emit real-time event to branch room
    emitToBranch(branch_id, 'queue:ticket-created', newQueue[0]);
    
    return res.status(201).json({
      success: true,
      message: "Queue entry created successfully",
      data: newQueue[0]
    });
  } catch (error) {
    console.error("Error creating queue entry:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create queue entry",
      error: error.message
    });
  }
};

// 4. Update queue status with enterprise automation
const updateQueueStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { queue_status } = req.body;
    
    const validStatuses = ['not_started', 'queued', 'serving', 'completed', 'no_show', 'cancelled'];
    if (!queue_status || !validStatuses.includes(queue_status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid queue status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Get current queue and booking details
    const [currentQueueRows] = await con.promise().query(`
      SELECT q.*, sb.id as booking_id, sb.service_id, sb.barber_id, sb.customer_id,
             sb.customer_name, sb.customer_email, sb.customer_phone, sb.reference_number,
             s.service_name, s.price, s.duration_minutes
      FROM queues q
      JOIN service_bookings sb ON q.booking_id = sb.id
      JOIN services s ON sb.service_id = s.id
      WHERE q.id = ?
    `, [id]);

    if (currentQueueRows.length === 0) {
      return res.status(404).json({ success: false, message: "Queue entry not found" });
    }

    const currentTicket = currentQueueRows[0];
    const branchId = currentTicket.branch_id || 1;
    const barberId = currentTicket.barber_id;

    // Update queue status
    await con.promise().query(
      `UPDATE queues SET queue_status = ?, updated_at = NOW() WHERE id = ?`,
      [queue_status, id]
    );

    // Automation branch for 'completed'
    let nextCustomer = null;
    if (queue_status === 'completed') {
      // 1. Mark booking completed
      await con.promise().query(
        `UPDATE service_bookings SET queue_status = 'completed', booking_status = 'completed', updated_at = NOW() WHERE id = ?`,
        [currentTicket.booking_id]
      );

      // 2. Consume service materials from branch inventory
      try {
        const [materials] = await con.promise().query(
          `SELECT item_id, quantity_required FROM service_material_requirements WHERE service_id = ?`,
          [currentTicket.service_id]
        );

        for (const mat of materials) {
          // Get current stock
          const [stockRows] = await con.promise().query(
            `SELECT quantity FROM branch_inventory WHERE branch_id = ? AND item_id = ?`,
            [branchId, mat.item_id]
          );

          const currentStock = stockRows[0] ? parseFloat(stockRows[0].quantity) : 0;
          const newStock = Math.max(0, currentStock - parseFloat(mat.quantity_required));

          await con.promise().query(
            `UPDATE branch_inventory SET quantity = ?, updated_at = NOW() WHERE branch_id = ? AND item_id = ?`,
            [newStock, branchId, mat.item_id]
          );

          await con.promise().query(
            `INSERT INTO inventory_transactions 
             (transaction_type, item_id, from_branch_id, quantity, previous_balance, new_balance, reference_id, notes)
             VALUES ('consumption', ?, ?, ?, ?, ?, ?, ?)`,
            [
              mat.item_id, branchId, mat.quantity_required, currentStock, newStock,
              currentTicket.reference_number, `Auto-consumed for completed booking #${currentTicket.booking_id}`
            ]
          );
        }
      } catch (matErr) {
        console.warn("[Queue] Material auto-consumption warning:", matErr.message);
      }

      // 3. Calculate and record barber commission
      if (barberId) {
        try {
          const [assignRows] = await con.promise().query(
            `SELECT commission_rate FROM employee_branch_assignments WHERE employee_id = ? AND branch_id = ? LIMIT 1`,
            [barberId, branchId]
          );
          const rate = assignRows[0] ? parseFloat(assignRows[0].commission_rate) : 15.00;
          const serviceAmount = parseFloat(currentTicket.price || 0);
          const commissionAmount = (serviceAmount * rate) / 100;

          await con.promise().query(
            `INSERT INTO barber_commissions 
             (booking_id, barber_id, branch_id, service_amount, commission_rate, commission_amount, status)
             VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
            [currentTicket.booking_id, barberId, branchId, serviceAmount, rate, commissionAmount]
          );
        } catch (comErr) {
          console.warn("[Queue] Barber commission recording warning:", comErr.message);
        }
      }

      // 4. Identify the NEXT eligible customer for THIS barber and branch
      if (barberId) {
        const [nextRows] = await con.promise().query(
          `SELECT q.id, q.reference_number, sb.customer_name, sb.customer_email, sb.customer_phone, s.service_name
           FROM queues q
           JOIN service_bookings sb ON q.booking_id = sb.id
           JOIN services s ON sb.service_id = s.id
           WHERE q.branch_id = ? AND sb.barber_id = ? AND q.queue_status = 'queued'
           ORDER BY q.queue_position ASC LIMIT 1`,
          [branchId, barberId]
        );
        if (nextRows.length > 0) {
          nextCustomer = nextRows[0];
        }
      }

      // 5. Recalculate remaining waiting positions for this branch
      const [remainingQueued] = await con.promise().query(
        `SELECT id, booking_id FROM queues 
         WHERE branch_id = ? AND queue_status = 'queued' 
         ORDER BY queue_position ASC, created_at ASC`,
        [branchId]
      );

      for (let i = 0; i < remainingQueued.length; i++) {
        const newPos = i + 1;
        const newWait = i * 30; // 30 min per slot
        await con.promise().query(
          `UPDATE queues SET queue_position = ?, estimated_wait_time = ? WHERE id = ?`,
          [newPos, newWait, remainingQueued[i].id]
        );
      }
    } else if (queue_status === 'serving') {
      await con.promise().query(
        `UPDATE service_bookings SET queue_status = 'serving', booking_status = 'in_progress', updated_at = NOW() WHERE id = ?`,
        [currentTicket.booking_id]
      );
    }

    // Fetch updated ticket
    const [updatedQueue] = await con.promise().query(
      `SELECT q.*, sb.customer_name, sb.customer_email, sb.customer_phone as phone_number, s.service_name, 
              sb.appointment_date, sb.appointment_time, e.name as barber_name
       FROM queues q
       JOIN service_bookings sb ON q.booking_id = sb.id
       JOIN services s ON sb.service_id = s.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       WHERE q.id = ?`,
      [id]
    );

    // Real-Time Socket.IO broadcasts
    emitToBranch(branchId, 'queue:status-updated', {
      ticket: updatedQueue[0],
      queue_status,
      nextCustomer
    });

    emitToTracker(currentTicket.reference_number, 'queue:tracker-update', {
      reference_number: currentTicket.reference_number,
      queue_status,
      queue_position: queue_status === 'completed' ? 0 : updatedQueue[0]?.queue_position
    });

    if (barberId) {
      emitToBarber(barberId, 'barber:queue-advanced', {
        completedId: id,
        nextCustomer
      });
    }

    // Email notification if applicable
    if (updatedQueue[0] && updatedQueue[0].customer_email) {
      amsMailer.sendQueueStatusUpdateEmail(
        updatedQueue[0].customer_email,
        updatedQueue[0].customer_name,
        updatedQueue[0].service_name,
        updatedQueue[0].reference_number,
        queue_status,
        updatedQueue[0].queue_position,
        updatedQueue[0].estimated_wait_time
      ).catch(err => console.error("Error sending queue status update email:", err));
    }
    
    return res.status(200).json({
      success: true,
      message: `Queue status updated to ${queue_status}`,
      data: updatedQueue[0],
      nextCustomer
    });
  } catch (error) {
    console.error("Error updating queue status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update queue status",
      error: error.message
    });
  }
};

// 5. Call next customer in queue (strictly respecting branch & barber isolation)
const callNext = async (req, res) => {
  try {
    const { barber_id } = req.params;
    const { branch_id } = req.query;
    
    let query = `
      SELECT q.id, q.branch_id, sb.reference_number, sb.customer_name, sb.customer_email 
      FROM queues q
      JOIN service_bookings sb ON q.booking_id = sb.id
      WHERE q.queue_status = 'queued'
    `;
    const params = [];
    
    if (branch_id && branch_id !== 'all') {
      query += " AND q.branch_id = ?";
      params.push(Number(branch_id));
    }

    if (barber_id) {
      query += " AND sb.barber_id = ?";
      params.push(Number(barber_id));
    }
    
    query += " ORDER BY q.queue_position ASC, q.created_at ASC LIMIT 1";
    
    const [nextInQueue] = await con.promise().query(query, params);
    
    if (nextInQueue.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No waiting customers in queue for this barber/branch"
      });
    }

    const ticketId = nextInQueue[0].id;
    const actualBranchId = nextInQueue[0].branch_id || 1;
    
    // Update queue status to serving
    await con.promise().query(
      `UPDATE queues SET queue_status = 'serving', updated_at = NOW() WHERE id = ?`,
      [ticketId]
    );
    
    await con.promise().query(
      `UPDATE service_bookings sb
       JOIN queues q ON sb.id = q.booking_id
       SET sb.queue_status = 'serving', sb.booking_status = 'in_progress', sb.updated_at = NOW()
       WHERE q.id = ?`,
      [ticketId]
    );
    
    const [updatedQueue] = await con.promise().query(
      `SELECT q.*, sb.customer_name, sb.customer_email, sb.customer_phone as phone_number, s.service_name, 
              sb.appointment_date, sb.appointment_time, e.name as barber_name
       FROM queues q
       JOIN service_bookings sb ON q.booking_id = sb.id
       JOIN services s ON sb.service_id = s.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       WHERE q.id = ?`,
      [ticketId]
    );

    // Socket.IO updates
    emitToBranch(actualBranchId, 'queue:status-updated', {
      ticket: updatedQueue[0],
      queue_status: 'serving'
    });

    emitToTracker(nextInQueue[0].reference_number, 'queue:tracker-update', {
      reference_number: nextInQueue[0].reference_number,
      queue_status: 'serving',
      queue_position: 1
    });

    if (barber_id) {
      emitToBarber(barber_id, 'barber:serving-customer', updatedQueue[0]);
    }

    if (updatedQueue[0] && updatedQueue[0].customer_email) {
      amsMailer.sendQueueStatusUpdateEmail(
        updatedQueue[0].customer_email,
        updatedQueue[0].customer_name,
        updatedQueue[0].service_name,
        updatedQueue[0].reference_number,
        'serving',
        1,
        0
      ).catch(err => console.error("Error sending call next email:", err));
    }
    
    return res.status(200).json({
      success: true,
      message: "Next customer called successfully",
      data: updatedQueue[0]
    });
  } catch (error) {
    console.error("Error calling next in queue:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to call next customer",
      error: error.message
    });
  }
};

// 6. Get queue stats with branch filtering
const getQueueStats = async (req, res) => {
  try {
    const { barber_id, branch_id, date } = req.query;
    
    let query = `
      SELECT 
        COUNT(CASE WHEN q.queue_status = 'queued' THEN 1 END) as waiting_count,
        COUNT(CASE WHEN q.queue_status = 'serving' THEN 1 END) as serving_count,
        COUNT(CASE WHEN q.queue_status = 'completed' THEN 1 END) as completed_count,
        COUNT(CASE WHEN q.queue_status = 'not_started' THEN 1 END) as not_started_count,
        COALESCE(AVG(CASE WHEN q.queue_status = 'queued' THEN q.estimated_wait_time END), 0) as avg_wait_time
      FROM queues q
      JOIN service_bookings sb ON q.booking_id = sb.id
      WHERE 1=1
    `;
    const params = [];
    
    if (branch_id && branch_id !== 'all') {
      query += " AND q.branch_id = ?";
      params.push(Number(branch_id));
    }

    if (barber_id) {
      query += " AND sb.barber_id = ?";
      params.push(barber_id);
    }
    
    if (date) {
      query += " AND sb.appointment_date = ?";
      params.push(date);
    }
    
    const [stats] = await con.promise().query(query, params);
    
    return res.status(200).json({
      success: true,
      data: stats[0] || {
        waiting_count: 0,
        serving_count: 0,
        completed_count: 0,
        not_started_count: 0,
        avg_wait_time: 0
      }
    });
  } catch (error) {
    console.error("Error fetching queue stats:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch queue statistics",
      error: error.message
    });
  }
};

module.exports = {
  getQueues,
  getQueueByReference,
  createQueueEntry,
  updateQueueStatus,
  callNext,
  getQueueStats,
  generateReferenceNumber
};
