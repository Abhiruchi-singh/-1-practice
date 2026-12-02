/** Mounts Core gateway features: each request is route-resolved, authenticated, plan-gated, then handled. */
const express = require('express');
const gateway = require('./gateway');

const relative = path => (path.replace(/\/+$/, '') || '/');

function respond(res, data) {
  res.set('Cache-Control', 'no-store');
  // Core requires a `data` key; services that return nothing (deletes) would otherwise send `{}`.
  res.status(200).json({ data: data === undefined ? null : data });
}

function fail(res, error) {
  const { status, error: code, message } = gateway.normalize(error);
  res.status(status).json({ error: code, message });
}

async function isEnabled(ctx, module) {
  try {
    await gateway.requireModule(ctx, module);
    return true;
  } catch (error) {
    if (error?.syncReason === 'not_in_plan') return false;
    throw error;
  }
}

function buildRouter(registry) {
  const router = express.Router();

  router.get('/_manifest', async (req, res) => {
    try {
      const ctx = await gateway.authenticate(req, '_manifest', '/');
      const features = [];
      for (const [feature, def] of Object.entries(registry)) {
        features.push({
          feature,
          module: def.module,
          enabled: await isEnabled(ctx, def.module),
          routes: def.routes.map(([method, path]) => ({ method, path })),
        });
      }
      respond(res, { features });
    } catch (error) {
      fail(res, error);
    }
  });

  for (const [feature, def] of Object.entries(registry)) {
    const sub = express.Router();
    for (const [method, pattern, handler] of def.routes) {
      sub[method.toLowerCase()](pattern, async (req, res) => {
        try {
          const ctx = await gateway.authenticate(req, feature, relative(req.path));
          await gateway.requireModule(ctx, def.module);
          respond(res, await handler(ctx, req));
        } catch (error) {
          fail(res, error);
        }
      });
    }
    router.use(`/${feature}`, sub);
  }

  router.use((req, res) => res.status(404).json({ error: 'not_found', message: 'Unknown gateway feature or path.' }));
  return router;
}

module.exports = buildRouter(require('./features'));
module.exports.buildRouter = buildRouter;
