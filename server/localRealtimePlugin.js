import { createCivicFixApiHandler } from './dbEngine.js';

export function localRealtimePlugin() {
  const apiHandler = createCivicFixApiHandler();

  const attachMiddleware = (middlewares) => {
    middlewares.use(async (req, res, next) => {
      const handled = await apiHandler(req, res, next);
      if (handled === false) next();
    });
  };

  return {
    name: 'civicfix-local-realtime-db',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}
