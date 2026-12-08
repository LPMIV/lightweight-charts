// Deliberately synthetic data so this public example is usable without a feed.
export function demo(options) {
    const pair = options.get('pair');
    const timeframe = options.get('timeframe');
    const period = { M15: 900, H1: 3600, H4: 14400, D: 86400 }[timeframe];
    const ending = 1796169600;
    const points = Array.from({length: 120}, (_, i) => ({
        time: ending - period * (119 - i),
        value: 1.18 + i * 0.00026 + Math.sin(i * 0.29) * 0.004 + Math.sin(i * 0.95) * 0.0015,
    }));
    const up = options.get('rule') !== 'negative_pearson';
    const ranked = [
        { pair: 'GBP_JPY', gap_pp: 0.61, r: -0.62, direction: 1, eligible: true, h4: 'aligned', h1: 'wait', m15: 'wait' },
        { pair: 'AUD_USD', gap_pp: -0.42, r: 0.26, direction: up ? -1 : 0, eligible: true, h4: 'wait', h1: 'wait', m15: 'aligned' },
        { pair: 'EUR_CHF', gap_pp: 0.18, r: 0.18, direction: 1, eligible: false },
    ];
    const start = ending - 119 * 86400;
    const series = Object.fromEntries(['AUD', 'CAD', 'CHF', 'EUR', 'GBP', 'JPY', 'NZD', 'USD'].map((code, j) =>
        [code, points.map((_, i) => ({time: start + i * 86400, value: Math.sin(i/9 + j*0.9) * 0.65}))]));
    return { pair, timeframe, basket_time: ending, ranked, shortlist: up ? ['GBP_JPY', 'AUD_USD'] : ['GBP_JPY'], series,
        candles: points.map(({time, value}, i) => ({ time, close: value, open: points[Math.max(i-1, 0)].value,
            high: Math.max(value, points[Math.max(i-1, 0)].value) + 0.0006,
            low: Math.min(value, points[Math.max(i-1, 0)].value) - 0.0006 })),
        rails: Object.fromEntries([['upper', 0.005], ['lower', -0.005]].map(([name, distance]) =>
            [name, points.slice(24).map(({time}, i) => ({time, value: 1.18 + (i+24) * 0.00026 + distance, color: '#43f291'}))])),
        correlation: points.map((_, i) => ({time: start + i * 86400, value: 0.65 * Math.sin(i/18)})),
    };
}
