const {range, get} = require('lodash');
const requiredParams = ['url', 'paramName'];

const isHelp = process.argv.slice(2).reduce((res, param) => {
    return res || /^--help$/.test(param)
}, false);

if (isHelp) {
    console.log('Help:\n')
    console.log('  url: url to test');
    console.log('  paramName: parameter to average');
    console.log('  count: number of measurements');
    console.log('\nExample: node run.js --url=https://softgamings.wlc.localhost/ --count=5 --paramName=lhr.audits.first-contentful-paint.numericValue\n');
    return;
}

const rx = /^--(.*)?\=(.*)$/;

const args = {};

process.argv.slice(2).map((param) => {
    const p = param.match(rx);
    if (p && p.length === 3) {
        return {
            name: p[1],
            value: p[2]
        };
    } else {
        return {};
    }

}).forEach((param) => {
    if (param && param.name && param.value) {
        args[param.name] = param.value;
    }
});

const isAllRequiredParams = requiredParams.reduce((res, param) => {
    return res && Object.keys(args).includes(param);
}, true);

if (!isAllRequiredParams) {
    console.log('Not all required params');
    return;
}

const url = args.url;
const count = args.count || 1;
const paramName = args.paramName;

async function run() {
    const {launch} = await import('chrome-launcher');
    const {default: lighthouse} = await import('lighthouse');
    const values = [];

    for (const index of range(count)) {
        console.log('attempt: ', index + 1);
        const chrome = await launch({chromeFlags: ['--headless', '--ignore-certificate-errors']});
        try {
            const report = await lighthouse(url, {
                output: 'json',
                onlyCategories: ['performance'],
                port: chrome.port
            });
            const value = get(report, paramName);
            console.log('result:', value);
            values.push(value);
        } finally {
            await chrome.kill();
        }
    }

    console.log('average result', values.reduce((sum, item) => sum + item, 0) / values.length);
}

run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
