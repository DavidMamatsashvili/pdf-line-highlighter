const stage = document.querySelector('#document-stage');
const pagesContainer = document.querySelector('#pdf-pages');
const emptyState = document.querySelector('#empty-state');
const lineCount = document.querySelector('#line-count');
const pageLabel = document.querySelector('#page-label');
const documentName = document.querySelector('#document-name');
const pdfInput = document.querySelector('#pdf-input');
const toast = document.querySelector('#toast');
let pdfDocument = null;
let lines = [];
let page = 0;
let selectedLine = 0;
let zoom = 100;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

function selectLine(index, shouldFocus = false) {
  selectedLine = Math.max(0, Math.min(index, lines.length - 1));
  updateReader(shouldFocus);
}

function updateReader(shouldFocus) {
  lines.forEach((line, index) => line.element.classList.toggle('is-current', index === selectedLine));
  const current = lines[selectedLine]?.element;
  if (current) {
    current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (shouldFocus) stage.focus({ preventScroll: true });
  }
  lineCount.textContent = lines.length ? `Line ${selectedLine + 1} / ${lines.length}` : 'No selectable text';
  pageLabel.textContent = pdfDocument ? `Page ${page + 1} of ${pdfDocument.numPages}` : 'No document';
  document.querySelector('#prev-page').disabled = page === 0;
  document.querySelector('#next-page').disabled = !pdfDocument || page === pdfDocument.numPages - 1;
}

function moveLine(direction) {
  const next = selectedLine + direction;
  if (next >= 0 && next < lines.length) return selectLine(next, true);
  const nextPage = page + direction;
  if (!pdfDocument || nextPage < 0 || nextPage >= pdfDocument.numPages) return;
  page = nextPage;
  renderCurrentPage(direction < 0).then(() => stage.focus({ preventScroll: true }));
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab' || event.target.matches('input, button:not(.pdf-line), label')) return;
  event.preventDefault();
  moveLine(event.shiftKey ? -1 : 1);
});

document.querySelector('#prev-page').addEventListener('click', () => { if (page) { page--; renderCurrentPage(); } });
document.querySelector('#next-page').addEventListener('click', () => { if (pdfDocument && page < pdfDocument.numPages - 1) { page++; renderCurrentPage(); } });
document.querySelector('#reset-focus').addEventListener('click', () => { if (!pdfDocument) return; page = 0; selectedLine = 0; renderCurrentPage().then(() => stage.focus()); });

document.querySelector('#zoom-in').addEventListener('click', () => changeZoom(10));
document.querySelector('#zoom-out').addEventListener('click', () => changeZoom(-10));
function changeZoom(amount) {
  zoom = Math.max(80, Math.min(130, zoom + amount));
  if (pdfDocument) renderCurrentPage();
  document.querySelector('#zoom-label').textContent = `${zoom}%`;
}

document.querySelector('#theme-button').addEventListener('click', () => document.body.classList.toggle('night'));

pdfInput.addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  await loadPdfData(await file.arrayBuffer(), file.name.replace(/\.pdf$/i, ''));
});

async function loadPdfData(data, title) {
  if (!window.pdfjsLib) return showToast('The bundled PDF reader could not be loaded.');
  try {
    showToast('Opening PDF…');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    pdfDocument = await pdfjsLib.getDocument({ data }).promise;
    page = 0; selectedLine = 0;
    documentName.textContent = title;
    emptyState.hidden = true;
    await renderCurrentPage();
    showToast(`${title} is ready for line focus.`);
  } catch (error) {
    showToast('Could not read that PDF. Please try another file.');
  }
}

async function renderCurrentPage(fromEnd = false) {
  if (!pdfDocument) return;
  pagesContainer.innerHTML = '';
  lines = [];
  selectedLine = 0;
  const pdfPage = await pdfDocument.getPage(page + 1);
  const scale = (zoom / 100) * 1.35;
  const viewport = pdfPage.getViewport({ scale });
  const wrapper = document.createElement('section');
  wrapper.className = 'pdf-page';
  wrapper.style.width = `${viewport.width}px`;
  wrapper.style.height = `${viewport.height}px`;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
  wrapper.append(canvas);
  await pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const text = await pdfPage.getTextContent();
  const grouped = new Map();
  text.items.filter(item => item.str.trim()).forEach(item => {
    const transformed = pdfjsLib.Util.transform(viewport.transform, item.transform);
    const y = Math.round(transformed[5] / 3) * 3;
    const height = Math.max(8, Math.hypot(transformed[2], transformed[3]));
    const width = Math.max(1, item.width * scale);
    grouped.set(y, [...(grouped.get(y) || []), { x: transformed[4], y: transformed[5], width, height }]);
  });
  const layer = document.createElement('div');
  layer.className = 'line-layer';
  [...grouped.entries()].sort((a, b) => a[0] - b[0]).forEach(([, pieces]) => {
    const left = Math.min(...pieces.map(piece => piece.x));
    const right = Math.max(...pieces.map(piece => piece.x + piece.width));
    const top = Math.min(...pieces.map(piece => piece.y - piece.height));
    const bottom = Math.max(...pieces.map(piece => piece.y));
    const line = document.createElement('button');
    line.className = 'pdf-line'; line.type = 'button';
    Object.assign(line.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    line.addEventListener('click', () => selectLine(lines.findIndex(entry => entry.element === line), true));
    layer.append(line); lines.push({ element: line });
  });
  wrapper.append(layer); pagesContainer.append(wrapper);
  if (fromEnd) selectedLine = Math.max(0, lines.length - 1);
  updateReader(false);
  stage.scrollTop = 0; stage.scrollLeft = 0;
}

updateReader(false);

const sourceUrl = new URLSearchParams(location.search).get('source');
if (sourceUrl && globalThis.chrome?.runtime?.sendMessage) {
  documentName.textContent = 'Loading PDF…';
  chrome.runtime.sendMessage({ type: 'load-pdf-url', url: sourceUrl }, (response) => {
    if (chrome.runtime.lastError || !response?.ok) {
      showToast('This PDF could not be opened. Try downloading it and using Open PDF.');
      documentName.textContent = 'Could not load PDF';
      return;
    }
    const filename = decodeURIComponent(sourceUrl.split('/').pop().split('?')[0]) || 'PDF document';
    loadPdfData(response.data, filename);
  });
}
