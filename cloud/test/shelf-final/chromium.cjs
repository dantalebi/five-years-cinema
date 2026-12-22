// Optional local runner for machines with system Chromium and no Playwright bundle.
const {chromium}=require('playwright');
const launch=chromium.launch.bind(chromium);
chromium.launch=(options={})=>launch({executablePath:'/usr/bin/chromium',...options});
