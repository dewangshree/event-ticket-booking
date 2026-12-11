if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;

const app = require('../backend/dist/serverless').default;

// The "/api/:path*" rewrite in vercel.json makes Vercel append the matched
// path as an extra "path" query parameter. The API rejects unknown query
// fields, so remove only that added parameter before Nest sees the request.
function stripRewriteParam(url) {
  const [pathname, query] = url.split('?');
  if (!query) return url;
  const params = new URLSearchParams(query);
  if (params.get('path') !== pathname.replace(/^\/api\/?/, '')) return url;
  params.delete('path');
  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
}

module.exports = (req, res) => {
  req.url = stripRewriteParam(req.url);
  // Vercel's helpers also pre-parse the original URL into req.query, which
  // would hide Express's own parser; drop it so Express reads the clean URL.
  if (Object.prototype.hasOwnProperty.call(req, 'query')) delete req.query;
  return app(req, res);
};
module.exports.stripRewriteParam = stripRewriteParam;
