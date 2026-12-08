import { CandlestickSeries, LineSeries, ColorType, createChart } from '../../dist/lightweight-charts.standalone.production.mjs';
import { demo } from './demo.mjs';

const controls = document.querySelector('#controls');
const lines = document.querySelector('#lines');
const status = document.querySelector('#status');
const legend = document.querySelector('#legend');
const shortlist = document.querySelector('#shortlist');
const rows = document.querySelector('#rows');
const useArchive = new URLSearchParams(location.search).get('data') === 'local';
const colors = { AUD: '#ff974f', CAD: '#ff626b', CHF: '#a98aff', EUR: '#79aaff', GBP: '#43eac9',
    JPY: '#f7dc75', NZD: '#80c7ff', USD: '#ace979' };
const chart = createChart(document.querySelector('#plot'), {
    autoSize: true,
    layout: { background: { type: ColorType.Solid, color: '#0d131c' }, textColor: '#cad7e3' },
    grid: { vertLines: { color: '#1c2a39' }, horzLines: { color: '#1c2a39' } },
    timeScale: { timeVisible: true, secondsVisible: false },
});
const price = chart.addSeries(CandlestickSeries, { upColor: '#42c9ae', downColor: '#f37883',
    borderVisible: false, wickUpColor: '#42c9ae', wickDownColor: '#f37883' }, 0);
const rails = ['upper', 'lower'].map(() => chart.addSeries(LineSeries, {
    lineWidth: 2, priceLineVisible: false, lastValueVisible: false,
}, 0));
const currencyLines = Object.fromEntries(Object.entries(colors).map(([code, color]) => [
    code, chart.addSeries(LineSeries, {color, title: code, lineWidth: 2, priceLineVisible: false,
        priceFormat: { type: 'custom', formatter: value => `${value.toFixed(2)}%` }}, 1),
]));
const pearson = chart.addSeries(LineSeries, {color: '#f7dc75', title: 'Pearson r', lineWidth: 2,
    priceLineVisible: false, autoscaleInfoProvider: () => ({priceRange: {minValue: -1, maxValue: 1}}) }, 2);
chart.panes()[0].setStretchFactor(2);
chart.panes()[1].setStretchFactor(1);
chart.panes()[2].setStretchFactor(1);

let pair = 'GBP_JPY';
let latest;
let request;

function button(symbol, direction) {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = symbol.replace('_', '/');
    item.dataset.direction = String(direction);
    item.onclick = () => { pair = symbol; refresh(); };
    return item;
}

function updateLines(data) {
    for (const [code, series] of Object.entries(currencyLines)) {
        const visible = lines.value === 'all' || data.pair.split('_').includes(code);
        series.setData(visible ? (data.series[code] ?? []) : []);
    }
}

function timing(value) {
    return { aligned: 'Yes', wait: 'Wait', quiet: 'Quiet', unavailable: '—' }[value] ?? '—';
}

function render(data) {
    const precision = data.pair.endsWith('_JPY') ? 3 : 5;
    price.applyOptions({priceFormat: {type: 'price', precision, minMove: 10 ** -precision}});
    price.setData(data.candles);
    rails[0].setData(data.rails.upper);
    rails[1].setData(data.rails.lower);
    updateLines(data);
    pearson.setData(data.correlation);
    if (data.candles.length > 1) {
        chart.timeScale().setVisibleRange({from: data.candles.at(-Math.min(75, data.candles.length)).time,
            to: data.candles.at(-1).time });
    }
    const title = document.createElement('strong');
    title.textContent = 'Shortlist';
    const choices = data.shortlist.map(symbol => button(symbol, data.ranked.find(row => row.pair === symbol).direction));
    shortlist.replaceChildren(title, ...choices);
    if (!choices.length) shortlist.append('No eligible pair meets this rule');
    rows.replaceChildren(...data.ranked.map(row => {
        const tr = document.createElement('tr');
        const pairCell = tr.insertCell();
        pairCell.append(button(row.pair, row.eligible ? row.direction : 0));
        const values = [row.gap_pp.toFixed(2), row.r?.toFixed(2) ?? '—', timing(row.h4), timing(row.h1), timing(row.m15)];
        values.forEach(value => { tr.insertCell().textContent = value; });
        if (!row.eligible) pairCell.append(' Study');
        return tr;
    }));
    status.textContent = `${useArchive ? 'Local archive' : 'Synthetic demo'} · ${data.pair.replace('_', '/')} · ${data.timeframe} · Daily basket ${new Date(data.basket_time * 1000).toISOString().slice(0, 10)} UTC`;
    legend.textContent = 'Price and prior channel rails · Daily currency return (%) · Pearson r';
}

async function refresh() {
    request?.abort();
    const current = new AbortController();
    request = current;
    const options = new URLSearchParams(new FormData(controls));
    options.set('pair', pair);
    try {
        let data;
        if (useArchive) {
            const response = await fetch(`http://127.0.0.1:8765/api/research/strength?${options}`, { signal: current.signal });
            const body = await response.json();
            if (!response.ok) throw new Error(body.error ?? 'Local research feed unavailable');
            data = body;
        } else {
            data = demo(options);
        }
        if (current.signal.aborted) return;
        latest = data;
        render(data);
    } catch (error) {
        if (!current.signal.aborted) status.textContent = error.message;
    }
}

controls.addEventListener('change', refresh);
lines.addEventListener('change', () => { if (latest) updateLines(latest); });
refresh();
