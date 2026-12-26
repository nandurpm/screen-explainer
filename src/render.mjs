import { createServer } from 'node:http';
import { demoProject } from './demo.mjs';
import { reportHtml } from './report.mjs';
import { reportRoute } from './privacy.mjs';

const port = Number(process.env.PORT || 4080);
const fullViewportCss = '<style id="render-full-viewport">html,body{width:100%;min-height:100%;margin:0}body{min-height:100vh}main,.wrap,.app,.container{max-width:none;box-sizing:border-box}@media(max-width:640px){body{min-width:0;overflow-x:hidden}}</style>';

// Host only bundled synthetic content; never inspect local report directories.
const html = reportHtml(demoProject).replace('</head>', fullViewportCss + '</head>');
const json = JSON.stringify(demoProject);
createServer((request, response) => {
  const route = reportRoute(request.method, request.url);
  if (!route) { response.writeHead(404); response.end('Report not found'); return; }
  response.writeHead(200, {'Content-Type':route.type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
  response.end(route.name.endsWith('.json') ? json : html);
}).listen(port, '0.0.0.0', () => console.log(JSON.stringify({port, mode:'synthetic-demo-report-host'})));
