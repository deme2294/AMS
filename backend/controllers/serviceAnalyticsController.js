const db = require('../models/db');

/**
 * Build reusable SQL filter clauses for category and price_tier across analytics queries.
 * Assumes `services` is aliased as `s` and `service_categories` as `c`.
 */
function buildAnalyticsFilters(query = {}) {
    const { category, price_tier } = query;
    const conditions = [];
    const params = [];

    if (category && category !== 'all') {
        conditions.push('c.category_name = ?');
        params.push(category);
    }

    if (price_tier === 'budget') {
        conditions.push('COALESCE(s.discount_price, s.price, 0) < 300');
    } else if (price_tier === 'standard') {
        conditions.push('COALESCE(s.discount_price, s.price, 0) BETWEEN 300 AND 700');
    } else if (price_tier === 'premium') {
        conditions.push('COALESCE(s.discount_price, s.price, 0) > 700');
    }

    return {
        conditions,
        params,
        hasFilter: conditions.length > 0,
    };
}

/**
 * Get service booking statistics (supports category & price_tier filters)
 */
exports.getServiceStats = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const { conditions, params } = buildAnalyticsFilters(req.query);

        const baseFrom = `
            FROM service_bookings sb
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
        `;

        const buildWhere = (extra = []) => {
            const all = [...conditions, ...extra];
            return all.length > 0 ? `WHERE ${all.join(' AND ')}` : '';
        };

        const [
            [totalBookings],
            [pendingBookings],
            [approvedBookings],
            [completedBookings],
            [changesRequested],
            [todayBookings],
            [weekBookings],
            [monthBookings],
            [queueCount],
            [servingCount]
        ] = await Promise.all([
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere()}`, params),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(["sb.approval_status = 'waiting'"])}`, params),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(["sb.approval_status = 'approved'"])}`, params),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(["(sb.status = 'completed' OR sb.booking_status = 'completed')"])}`, params),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(["sb.approval_status = 'rejected'"])}`, params),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(['DATE(sb.appointment_date) = ?'])}`, [...params, today]),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(['YEARWEEK(sb.appointment_date) = YEARWEEK(NOW())'])}`, params),
            db.promise().query(`SELECT COUNT(*) as count ${baseFrom} ${buildWhere(['MONTH(sb.appointment_date) = MONTH(NOW()) AND YEAR(sb.appointment_date) = YEAR(NOW())'])}`, params),
            db.promise().query(
                `SELECT COUNT(*) as count
                 FROM queues q
                 LEFT JOIN service_bookings sb ON sb.id = q.booking_id
                 LEFT JOIN services s ON s.id = COALESCE(q.service_id, sb.service_id)
                 LEFT JOIN service_categories c ON c.id = s.category_id
                 ${buildWhere(["q.queue_status = 'queued'"])}`,
                params
            ),
            db.promise().query(
                `SELECT COUNT(*) as count
                 FROM queues q
                 LEFT JOIN service_bookings sb ON sb.id = q.booking_id
                 LEFT JOIN services s ON s.id = COALESCE(q.service_id, sb.service_id)
                 LEFT JOIN service_categories c ON c.id = s.category_id
                 ${buildWhere(["q.queue_status = 'serving'"])}`,
                params
            ),
        ]);

        res.json({
            success: true,
            data: {
                total: totalBookings[0].count,
                pending: pendingBookings[0].count,
                approved: approvedBookings[0].count,
                completed: completedBookings[0].count,
                changes_requested: changesRequested[0].count,
                today: todayBookings[0].count,
                thisWeek: weekBookings[0].count,
                thisMonth: monthBookings[0].count,
                inQueue: queueCount[0].count,
                serving: servingCount[0].count
            }
        });
    } catch (error) {
        console.error('Error fetching service stats:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch service stats' });
    }
};

/**
 * Get bookings by day for the past N days
 */
exports.getDailyBookings = async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const allConditions = ['sb.appointment_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)', ...conditions];

        const [dailyBookings] = await db.promise().query(`
            SELECT 
                DATE(sb.appointment_date) as date,
                COUNT(*) as total,
                SUM(CASE WHEN sb.approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN sb.approval_status = 'waiting' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN (sb.status = 'completed' OR sb.booking_status = 'completed') THEN 1 ELSE 0 END) as completed
            FROM service_bookings sb
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
            WHERE ${allConditions.join(' AND ')}
            GROUP BY DATE(sb.appointment_date)
            ORDER BY date ASC
        `, [days, ...params]);
        
        res.json({
            success: true,
            data: dailyBookings
        });
    } catch (error) {
        console.error('Error fetching daily bookings:', error.message);
        res.json({ success: true, data: [] });
    }
};

/**
 * Get bookings by month for the past N months
 */
exports.getMonthlyBookings = async (req, res) => {
    try {
        const months = parseInt(req.query.months) || 12;
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const allConditions = ['sb.appointment_date >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)', ...conditions];

        const [monthlyBookings] = await db.promise().query(`
            SELECT 
                DATE_FORMAT(sb.appointment_date, '%Y-%m') as month,
                DATE_FORMAT(sb.appointment_date, '%M %Y') as month_name,
                COUNT(*) as total,
                SUM(CASE WHEN sb.approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN (sb.status = 'completed' OR sb.booking_status = 'completed') THEN 1 ELSE 0 END) as completed
            FROM service_bookings sb
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
            WHERE ${allConditions.join(' AND ')}
            GROUP BY DATE_FORMAT(sb.appointment_date, '%Y-%m'), month_name
            ORDER BY month ASC
        `, [months, ...params]);
        
        res.json({
            success: true,
            data: monthlyBookings
        });
    } catch (error) {
        console.error('Error fetching monthly bookings:', error.message);
        res.json({ success: true, data: [] });
    }
};

/**
 * Get service category breakdown
 */
exports.getCategoryBreakdown = async (req, res) => {
    try {
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const [categories] = await db.promise().query(`
            SELECT 
                c.category_name as category,
                COUNT(sb.id) as total_bookings,
                SUM(CASE WHEN (sb.status = 'completed' OR sb.booking_status = 'completed') THEN 1 ELSE 0 END) as completed,
                COALESCE(AVG(s.price), 0) as avg_price
            FROM service_categories c
            LEFT JOIN services s ON s.category_id = c.id
            LEFT JOIN service_bookings sb ON sb.service_id = s.id
            ${whereSql}
            GROUP BY c.id, c.category_name
            ORDER BY total_bookings DESC
        `, params);
        
        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        console.error('Error fetching category breakdown:', error.message);
        res.json({ success: true, data: [] });
    }
};

/**
 * Get service breakdown (most popular services)
 */
exports.getServiceBreakdown = async (req, res) => {
    try {
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const [services] = await db.promise().query(`
            SELECT 
                s.service_name as service,
                s.price,
                c.category_name as category,
                COUNT(sb.id) as total_bookings,
                SUM(CASE WHEN (sb.status = 'completed' OR sb.booking_status = 'completed') THEN 1 ELSE 0 END) as completed
            FROM services s
            LEFT JOIN service_bookings sb ON sb.service_id = s.id
            LEFT JOIN service_categories c ON c.id = s.category_id
            ${whereSql}
            GROUP BY s.id, s.service_name, s.price, c.category_name
            ORDER BY total_bookings DESC
            LIMIT 20
        `, params);
        
        res.json({
            success: true,
            data: services
        });
    } catch (error) {
        console.error('Error fetching service breakdown:', error.message);
        res.json({ success: true, data: [] });
    }
};

/**
 * Get barber performance statistics
 */
exports.getBarberPerformance = async (req, res) => {
    try {
        const [employees] = await db.promise().query('SELECT employee_id, fname, lname FROM employees LIMIT 1');
        if (employees.length === 0) {
            return res.json({ success: true, data: [] });
        }

        const { conditions, params } = buildAnalyticsFilters(req.query);
        const joinFilterSql = conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        const [barbers] = await db.promise().query(`
            SELECT 
                e.employee_id as barber_id,
                CONCAT(COALESCE(e.fname, 'Unknown'), ' ', COALESCE(e.lname, 'Barber')) as barber_name,
                COUNT(CASE WHEN s.id IS NOT NULL ${joinFilterSql} THEN sb.id END) as total_bookings,
                SUM(CASE WHEN (sb.status = 'completed' OR sb.booking_status = 'completed') AND s.id IS NOT NULL ${joinFilterSql} THEN 1 ELSE 0 END) as completed_bookings,
                COALESCE(AVG(CASE WHEN s.id IS NOT NULL ${joinFilterSql} THEN s.price END), 0) as avg_service_price
            FROM employees e
            LEFT JOIN service_bookings sb ON sb.barber_id = e.employee_id
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
            GROUP BY e.employee_id, e.fname, e.lname
            ORDER BY total_bookings DESC
            LIMIT 20
        `, [...params, ...params, ...params]);
        
        res.json({
            success: true,
            data: barbers
        });
    } catch (error) {
        console.error('Error fetching barber performance:', error.message);
        res.json({ success: true, data: [] });
    }
};

/**
 * Get booking status distribution
 */
exports.getStatusDistribution = async (req, res) => {
    try {
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const [statuses] = await db.promise().query(`
            SELECT 
                sb.approval_status as status,
                COUNT(*) as count
            FROM service_bookings sb
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
            ${whereSql}
            GROUP BY sb.approval_status
        `, params);
        
        const [completionStatuses] = await db.promise().query(`
            SELECT 
                sb.status,
                COUNT(*) as count
            FROM service_bookings sb
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
            ${whereSql}
            GROUP BY sb.status
        `, params);
        
        res.json({
            success: true,
            data: {
                approval_status: statuses,
                booking_status: completionStatuses
            }
        });
    } catch (error) {
        console.error('Error fetching status distribution:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch status distribution' });
    }
};

/**
 * Get recent bookings for dashboard
 */
exports.getRecentBookings = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        
        const [bookings] = await db.promise().query(`
            SELECT 
                sb.id,
                sb.reference_number,
                sb.appointment_date,
                sb.appointment_time,
                sb.approval_status,
                sb.status as booking_status,
                sb.customer_name,
                sb.customer_phone,
                s.service_name,
                s.price,
                CONCAT(COALESCE(e.fname, ''), ' ', COALESCE(e.lname, '')) as barber_name
            FROM service_bookings sb
            LEFT JOIN services s ON s.id = sb.service_id
            LEFT JOIN service_categories c ON c.id = s.category_id
            LEFT JOIN employees e ON e.employee_id = sb.barber_id
            ${whereSql}
            ORDER BY sb.created_at DESC
            LIMIT ?
        `, [...params, limit]);
        
        res.json({
            success: true,
            data: bookings
        });
    } catch (error) {
        console.error('Error fetching recent bookings:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch recent bookings' });
    }
};

/**
 * Get revenue statistics
 */
exports.getRevenueStats = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const { conditions, params } = buildAnalyticsFilters(req.query);
        const completedCond = "(sb.status = 'completed' OR sb.booking_status = 'completed')";

        const buildWhere = (extra = []) => `WHERE ${[completedCond, ...conditions, ...extra].join(' AND ')}`;

        const [
            [todayRevenue],
            [weekRevenue],
            [monthRevenue],
            [totalRevenue]
        ] = await Promise.all([
            db.promise().query(
                `SELECT COALESCE(SUM(s.price), 0) as total
                 FROM service_bookings sb
                 JOIN services s ON s.id = sb.service_id
                 LEFT JOIN service_categories c ON c.id = s.category_id
                 ${buildWhere(['DATE(sb.appointment_date) = ?'])}`,
                [...params, today]
            ),
            db.promise().query(
                `SELECT COALESCE(SUM(s.price), 0) as total
                 FROM service_bookings sb
                 JOIN services s ON s.id = sb.service_id
                 LEFT JOIN service_categories c ON c.id = s.category_id
                 ${buildWhere(['YEARWEEK(sb.appointment_date) = YEARWEEK(NOW())'])}`,
                params
            ),
            db.promise().query(
                `SELECT COALESCE(SUM(s.price), 0) as total
                 FROM service_bookings sb
                 JOIN services s ON s.id = sb.service_id
                 LEFT JOIN service_categories c ON c.id = s.category_id
                 ${buildWhere(['MONTH(sb.appointment_date) = MONTH(NOW()) AND YEAR(sb.appointment_date) = YEAR(NOW())'])}`,
                params
            ),
            db.promise().query(
                `SELECT COALESCE(SUM(s.price), 0) as total
                 FROM service_bookings sb
                 JOIN services s ON s.id = sb.service_id
                 LEFT JOIN service_categories c ON c.id = s.category_id
                 ${buildWhere()}`,
                params
            ),
        ]);
        
        res.json({
            success: true,
            data: {
                today: todayRevenue[0].total,
                thisWeek: weekRevenue[0].total,
                thisMonth: monthRevenue[0].total,
                total: totalRevenue[0].total
            }
        });
    } catch (error) {
        console.error('Error fetching revenue stats:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch revenue stats' });
    }
};
