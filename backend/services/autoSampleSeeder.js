const db = require('../models/db');

const formatYMD = (d) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const shiftDays = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
};

const runAutoSampleSeed = async () => {
  try {
    const [[svcCount]] = await db.promise().query('SELECT COUNT(*) AS cnt FROM services WHERE status = "active"');
    if (!svcCount?.cnt) return;

    const [services] = await db.promise().query('SELECT id, service_name FROM services WHERE status = "active" ORDER BY id ASC LIMIT 12');
    const [employees] = await db.promise().query('SELECT employee_id FROM employees ORDER BY employee_id ASC LIMIT 8');
    const [customers] = await db.promise().query('SELECT user_id FROM users WHERE role_id = 3 ORDER BY user_id ASC LIMIT 3');

    if (services.length === 0) return;
    const customerId = customers[0]?.user_id || null;
    const barberIds = employees.length > 0 ? employees.map((e) => e.employee_id) : [null];

    // 1. Seed sample service_bookings & queues across last 6 months + this week + today
    const [[bkCount]] = await db.promise().query('SELECT COUNT(*) AS cnt FROM service_bookings');
    if (Number(bkCount?.cnt || 0) < 15) {
      const sampleNames = [
        'Abebe Kebede', 'Sara Mekonnen', 'Dawit Tadesse', 'Hanna Girma',
        'Yonas Bekele', 'Meron Tesfaye', 'Kaleb Alemu', 'Tigist Haile',
        'Biniyam Assefa', 'Lidya Worku', 'Samuel Getachew', 'Rahel Desta',
      ];
      const times = ['09:30:00', '10:30:00', '11:30:00', '13:30:00', '15:00:00', '16:30:00'];

      // Spread 28 bookings across 0..165 days ago so monthly, weekly, daily curves & bars look rich
      const schedulePlan = [
        { daysAgo: 0, booking_status: 'pending', approval_status: 'waiting', queue_status: 'not_started' },
        { daysAgo: 0, booking_status: 'confirmed', approval_status: 'approved', queue_status: 'serving' },
        { daysAgo: 0, booking_status: 'confirmed', approval_status: 'approved', queue_status: 'queued' },
        { daysAgo: 1, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 2, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 3, booking_status: 'pending', approval_status: 'waiting', queue_status: 'not_started' },
        { daysAgo: 4, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 6, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 9, booking_status: 'confirmed', approval_status: 'approved', queue_status: 'queued' },
        { daysAgo: 12, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 15, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 18, booking_status: 'cancelled', approval_status: 'rejected', queue_status: 'not_started' },
        { daysAgo: 22, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 27, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 34, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 39, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 45, booking_status: 'confirmed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 52, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 64, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 72, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 80, booking_status: 'cancelled', approval_status: 'rejected', queue_status: 'not_started' },
        { daysAgo: 95, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 105, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 118, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 128, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 140, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 152, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
        { daysAgo: 162, booking_status: 'completed', approval_status: 'approved', queue_status: 'completed' },
      ];

      let queuePos = 1;
      for (let i = 0; i < schedulePlan.length; i++) {
        const plan = schedulePlan[i];
        const dt = shiftDays(plan.daysAgo);
        const ymd = formatYMD(dt);
        const svc = services[i % services.length];
        const barberId = barberIds[i % barberIds.length];
        const custName = sampleNames[i % sampleNames.length];
        const ref = `BOOK-SMP-${String(i + 1).padStart(3, '0')}`;
        const timeSlot = times[i % times.length];
        const phone = `0911${String(100000 + i * 731).slice(0, 6)}`;
        const email = `${custName.toLowerCase().replace(/\s+/g, '.')}@example.com`;

        const [existingRef] = await db.promise().query(
          'SELECT id FROM service_bookings WHERE reference_number = ? LIMIT 1',
          [ref]
        );
        if (existingRef.length > 0) continue;

        const [ins] = await db.promise().query(
          `INSERT INTO service_bookings
           (reference_number, branch_id, customer_id, service_id, barber_id,
            customer_name, customer_email, customer_phone, appointment_date, appointment_time,
            booking_note, booking_status, approval_status, queue_status, created_at, updated_at)
           VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ref,
            customerId,
            svc.id,
            barberId,
            custName,
            email,
            phone,
            ymd,
            timeSlot,
            `Sample booking for ${svc.service_name}`,
            plan.booking_status,
            plan.approval_status,
            plan.queue_status,
            dt,
            dt,
          ]
        );

        if (['queued', 'serving', 'completed'].includes(plan.queue_status)) {
          await db.promise().query(
            `INSERT IGNORE INTO queues (booking_id, reference_number, queue_position, estimated_wait_time, queue_status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [ins.insertId, ref, queuePos++, 15, plan.queue_status, dt, dt]
          );
        }
      }
      console.log('✅ Auto-seeded sample service_bookings & queues for analytics');
    }

    // 2. Seed sample complaints & feedback if < 6 rows
    const [[compCount]] = await db.promise().query('SELECT COUNT(*) AS cnt FROM complaints');
    if (Number(compCount?.cnt || 0) < 6) {
      const sampleComplaints = [
        {
          ref: 'COMP-SMP-001',
          name: 'Sara Mekonnen',
          email: 'sara.mekonnen@example.com',
          phone: '0911223344',
          title: 'Wait time slightly longer than scheduled',
          desc: 'Loved the blowout finish, though my chair started 15 minutes late.',
          type: 'services',
          priority: 'Medium',
          status: 'Resolved',
          response: 'Thank you Sara! We have added extra buffer slots during peak afternoon hours.',
        },
        {
          ref: 'COMP-SMP-002',
          name: 'Abebe Kebede',
          email: 'abebe.kebede@example.com',
          phone: '0911556677',
          title: 'Request for beard oil brand options',
          desc: 'Would love more organic beard conditioning choices during grooming.',
          type: 'feedback',
          priority: 'Low',
          status: 'In Progress',
          response: null,
        },
        {
          ref: 'COMP-SMP-003',
          name: 'Hanna Girma',
          email: 'hanna.girma@example.com',
          phone: '0911889900',
          title: 'Booking confirmation SMS delay',
          desc: 'Did not receive SMS confirmation immediately after rescheduling.',
          type: 'services',
          priority: 'High',
          status: 'Pending',
          response: null,
        },
        {
          ref: 'COMP-SMP-004',
          name: 'Dawit Tadesse',
          email: 'dawit.tadesse@example.com',
          phone: '0922334455',
          title: 'Great fade & clean station',
          desc: 'Very hygienic tools and friendly barber service.',
          type: 'feedback',
          priority: 'Low',
          status: 'Closed',
          response: 'Thank you for your positive feedback, Dawit!',
        },
        {
          ref: 'COMP-SMP-005',
          name: 'Meron Tesfaye',
          email: 'meron.tesfaye@example.com',
          phone: '0933445566',
          title: 'Facial room temperature inquiry',
          desc: 'Spa treatment room felt a bit cool during the session.',
          type: 'services',
          priority: 'Medium',
          status: 'Pending',
          response: null,
        },
        {
          ref: 'COMP-SMP-006',
          name: 'Yonas Bekele',
          email: 'yonas.bekele@example.com',
          phone: '0944556677',
          title: 'Double charge inquiry on POS receipt',
          desc: 'Please verify my card receipt from yesterday afternoon.',
          type: 'billing',
          priority: 'Critical',
          status: 'In Progress',
          response: null,
        },
      ];

      for (const c of sampleComplaints) {
        const [exists] = await db.promise().query(
          'SELECT complaint_id FROM complaints WHERE reference_number = ? LIMIT 1',
          [c.ref]
        );
        if (exists.length > 0) continue;

        await db.promise().query(
          `INSERT INTO complaints
           (reference_number, user_id, name, email, phone_number, title, description,
            complaint_type, priority, status, admin_response, is_public, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
          [c.ref, customerId, c.name, c.email, c.phone, c.title, c.desc, c.type, c.priority, c.status, c.response]
        );
      }
      console.log('✅ Auto-seeded sample complaints & feedback for analytics');
    }

    // 3. Seed upcoming availability_slots for today & tomorrow if < 5
    const todayYMD = formatYMD(new Date());
    const tomorrowYMD = formatYMD(shiftDays(-1));
    const [[slotCount]] = await db.promise().query(
      'SELECT COUNT(*) AS cnt FROM availability_slots WHERE available_date >= ?',
      [todayYMD]
    );
    if (Number(slotCount?.cnt || 0) < 5) {
      const slotTimes = [
        ['10:00:00', '11:00:00'],
        ['11:30:00', '12:30:00'],
        ['14:00:00', '15:00:00'],
        ['16:00:00', '17:00:00'],
      ];
      for (const svc of services.slice(0, 4)) {
        for (const [st, et] of slotTimes) {
          await db.promise().query(
            `INSERT INTO availability_slots
             (service_id, barber_id, available_date, start_time, end_time, max_bookings, slot_status, created_at)
             VALUES (?, NULL, ?, ?, ?, 3, 'available', NOW())`,
            [svc.id, tomorrowYMD, st, et]
          ).catch(() => {});
        }
      }
      console.log('✅ Auto-seeded upcoming availability slots');
    }
  } catch (err) {
    console.warn('[AutoSampleSeeder] Non-critical note:', err.message);
  }
};

module.exports = { runAutoSampleSeed };
