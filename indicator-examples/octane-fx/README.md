# Octane FX dashboard example

This example draws candle prices and channel rails above daily currency strength and Pearson correlation. The table links pair rankings to the chart. The bundled demo uses synthetic values.

Build the fork with npm ci and npm run build:prod. Serve the repository from a loopback HTTP server such as python -m http.server 5173 --bind 127.0.0.1. Open /indicator-examples/octane-fx/ on that local server.

Append ?data=local to read a separate loopback backend at 127.0.0.1:8765. The backend supplies /api/research/strength with bounded controls for instrument, timeframe, ranking and basket method. Each response has candles, upper and lower rails, currency lines, Pearson points, pair ranks and a shortlist. Price and indicator points use ascending Unix seconds. All calculations and any broker authentication belong to the backend. The chart renders the result using standard Lightweight Charts series and panes.

This example contains no proprietary indicators, market data, or order routing.
