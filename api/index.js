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
  return app(req, res);
};
module.exports.stripRewriteParam = stripRewriteParam;
