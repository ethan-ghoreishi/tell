// Until Tell 8 has a worker on this device, an installed Tell answers this address with its own page,
// which then asks for its own script here, where only Tell 8's files are. The build leaves this file
// under that name: it puts Tell 8's page where the other one was. Tell 8 then installs its worker, so
// this happens once.
const page = await fetch('./index.html', { cache: 'no-store' }).catch(() => null);
if (page?.ok) {
  document.open();
  document.write(await page.text());
  document.close();
} else {
  document.body.textContent = 'Tell Decide couldn’t be loaded. Check your connection, then reload.';
}
