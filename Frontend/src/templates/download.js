import { exportBundle } from '../api/client';
export async function download(template, values, format) {
  const config = JSON.stringify({ template, values }, null, 2);
  let file = config,
    ext = format;
  if (format === 'html') {
    const { js, css, notices } = await exportBundle(template.id, format);
    const title = template.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    file =
      '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      title +
      '</title><style>' +
      css +
      '</style></head><body><!--' +
      notices.replaceAll('--', '- -') +
      '--><div id="root"></div><script>window.__SITE__=' +
      JSON.stringify({ values }).replaceAll('<', '\\u003c') +
      ';</script><script>' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script></body></html>';
  } else if (format !== 'json') {
    const { unzipSync, zipSync, strToU8 } = await import('fflate');
    const files = unzipSync(await exportBundle(template.id, format));
    files['config.json'] = strToU8(config);
    file = zipSync(files);
    ext = format + '.zip';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([file], {
      type: format === 'html' ? 'text/html' : format === 'json' ? 'application/json' : 'application/zip',
    }),
  );
  a.download = template.id + '.' + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
