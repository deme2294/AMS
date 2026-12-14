const pool = require('../models/db');

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

/**
 * Public: Get published blog posts
 */
exports.getPublicBlogPosts = async (req, res) => {
  try {
    const { category, search, limit = 20, page = 1 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    let where = ['is_published = 1'];
    let params = [];

    if (category) {
      where.push('category = ?');
      params.push(category);
    }

    if (search) {
      where.push('(title LIKE ? OR summary LIKE ? OR tags LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;

    const [posts] = await pool.promise().query(
      `SELECT id, title, slug, summary, featured_image, author_name, category, tags,
              views_count, created_at, updated_at
       FROM blog_posts
       ${whereSql}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit, 10), offset]
    );

    const [countRows] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM blog_posts ${whereSql}`,
      params
    );

    res.json({
      success: true,
      posts,
      total: countRows[0]?.total || 0,
      page: parseInt(page, 10)
    });
  } catch (err) {
    console.error('[BLOG] Error fetching public posts:', err);
    res.status(500).json({ success: false, message: 'Failed to load blog posts.' });
  }
};

/**
 * Public: Get single post by slug & increment views
 */
exports.getPublicPostBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const [posts] = await pool.promise().query(
      `SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1`,
      [slug]
    );

    if (posts.length === 0) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    // Increment views asynchronously
    pool.promise().query(
      `UPDATE blog_posts SET views_count = views_count + 1 WHERE id = ?`,
      [posts[0].id]
    ).catch(e => console.warn('[BLOG] View count increment failed:', e.message));

    res.json({ success: true, post: posts[0] });
  } catch (err) {
    console.error('[BLOG] Error loading post:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve article.' });
  }
};

/**
 * Admin: List all posts
 */
exports.getAllBlogPosts = async (req, res) => {
  try {
    const [posts] = await pool.promise().query(
      `SELECT * FROM blog_posts ORDER BY created_at DESC`
    );
    res.json({ success: true, posts });
  } catch (err) {
    console.error('[BLOG] Admin fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to load articles list.' });
  }
};

/**
 * Admin: Create post
 */
exports.createBlogPost = async (req, res) => {
  try {
    const {
      title,
      summary,
      content,
      featured_image,
      category = 'Hair Care & Styling',
      tags = 'grooming,salon',
      seo_meta_title,
      seo_meta_description,
      is_published = 1
    } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }

    const slug = slugify(title) + '-' + Math.floor(100 + Math.random() * 900);
    const authorName = req.user?.name || 'Salon Master Editor';

    const [result] = await pool.promise().query(`
      INSERT INTO blog_posts
      (title, slug, summary, content, featured_image, author_id, author_name, category, tags, seo_meta_title, seo_meta_description, is_published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [title, slug, summary, content, featured_image, req.user?.user_id, authorName, category, tags, seo_meta_title || title, seo_meta_description || summary, is_published ? 1 : 0]);

    res.status(201).json({
      success: true,
      message: 'Article published successfully',
      post_id: result.insertId,
      slug
    });
  } catch (err) {
    console.error('[BLOG] Error creating article:', err);
    res.status(500).json({ success: false, message: 'Failed to publish article: ' + err.message });
  }
};

/**
 * Admin: Update post
 */
exports.updateBlogPost = async (req, res) => {
  try {
    const postId = req.params.id;
    const {
      title,
      summary,
      content,
      featured_image,
      category,
      tags,
      seo_meta_title,
      seo_meta_description,
      is_published
    } = req.body;

    await pool.promise().query(`
      UPDATE blog_posts SET
        title = COALESCE(?, title),
        summary = COALESCE(?, summary),
        content = COALESCE(?, content),
        featured_image = COALESCE(?, featured_image),
        category = COALESCE(?, category),
        tags = COALESCE(?, tags),
        seo_meta_title = COALESCE(?, seo_meta_title),
        seo_meta_description = COALESCE(?, seo_meta_description),
        is_published = COALESCE(?, is_published)
      WHERE id = ?
    `, [title, summary, content, featured_image, category, tags, seo_meta_title, seo_meta_description, is_published !== undefined ? (is_published ? 1 : 0) : null, postId]);

    res.json({ success: true, message: 'Article updated successfully' });
  } catch (err) {
    console.error('[BLOG] Update error:', err);
    res.status(500).json({ success: false, message: 'Failed to update article.' });
  }
};

/**
 * Admin: Delete post
 */
exports.deleteBlogPost = async (req, res) => {
  try {
    const postId = req.params.id;
    await pool.promise().query(`DELETE FROM blog_posts WHERE id = ?`, [postId]);
    res.json({ success: true, message: 'Article deleted successfully' });
  } catch (err) {
    console.error('[BLOG] Delete error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete article.' });
  }
};

/**
 * SEO: XML Sitemap generator
 */
exports.getSitemapXml = async (req, res) => {
  try {
    const baseUrl = process.env.PUBLIC_URL || 'http://localhost:3034';

    const [posts] = await pool.promise().query(
      `SELECT slug, updated_at FROM blog_posts WHERE is_published = 1`
    );

    const [services] = await pool.promise().query(
      `SELECT id, updated_at FROM services WHERE is_available = 1 OR status = 'active'`
    );

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    // Static pages
    const staticPages = [
      { loc: '/', priority: '1.0', changefreq: 'daily' },
      { loc: '/services', priority: '0.9', changefreq: 'weekly' },
      { loc: '/complaints', priority: '0.6', changefreq: 'monthly' },
      { loc: '/rate-services', priority: '0.6', changefreq: 'monthly' }
    ];

    staticPages.forEach(p => {
      xml += `  <url>\n    <loc>${baseUrl}${p.loc}</loc>\n    <priority>${p.priority}</priority>\n    <changefreq>${p.changefreq}</changefreq>\n  </url>\n`;
    });

    // Services
    services.forEach(s => {
      xml += `  <url>\n    <loc>${baseUrl}/services/${s.id}</loc>\n    <priority>0.8</priority>\n    <changefreq>weekly</changefreq>\n  </url>\n`;
    });

    // Blog Articles
    posts.forEach(p => {
      const lastMod = p.updated_at ? new Date(p.updated_at).toISOString().split('T')[0] : '2026-11-28';
      xml += `  <url>\n    <loc>${baseUrl}/blog/${p.slug}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <priority>0.7</priority>\n    <changefreq>monthly</changefreq>\n  </url>\n`;
    });

    xml += `</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    console.error('[BLOG] Sitemap error:', err);
    res.status(500).send('Error generating sitemap');
  }
};
