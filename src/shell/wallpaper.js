import { get, set } from 'idb-keyval';

const key = 'hawpiw-wallpaper';
const hint = 'JPG, PNG, atau WebP hingga 10 MB';

export function mountWallpaper(desktop, toggle) {
  const dialog = document.getElementById('wallpaper');
  const input = dialog.querySelector('input');
  const status = dialog.querySelector('small');
  const presets = dialog.querySelectorAll('.presets button');
  const apply = dialog.querySelector('#apply');
  const upload = dialog.querySelector('#upload');
  let saved = 'bawaan';
  let draft;
  let url;

  function preview(value) {
    status.textContent = hint;
    if (draft === value) return;
    draft = value;
    if (url) URL.revokeObjectURL(url);
    url = value instanceof Blob ? URL.createObjectURL(value) : null;
    desktop.className = url ? 'foto' : value;
    desktop.style.backgroundImage = url ? `url("${url}")` : '';
    for (const button of presets) button.setAttribute('aria-pressed', button.className === value);
    upload.setAttribute('aria-pressed', !!url);
  }

  // Simpan preferensi di luar filesystem teks yang bisa diakses aplikasi.
  const ready = get(key).then(value => {
    // WebKit bisa menolak File di IndexedDB, jadi simpan byte dan tipe gambar.
    if (value?.bytes) saved = new Blob([value.bytes], { type: value.type });
    else if (Array.from(presets).some(b => b.className === value)) saved = value;
    preview(saved);
  }).catch(() => console.warn('Wallpaper tidak dapat dimuat'));

  async function open() {
    await ready;
    preview(saved);
    dialog.showModal();
    dialog.querySelector('[aria-pressed=true]').focus();
  }
  toggle.onclick = open;
  desktop.oncontextmenu = e => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    open();
  };
  for (const button of presets) button.onclick = () => preview(button.className);
  upload.onclick = () => input.click();
  // Saat gambar dibaca atau disimpan, cegah pilihan yang saling menimpa.
  dialog.oncancel = e => { if (dialog.inert) e.preventDefault(); };
  input.onchange = async () => {
    const [file] = input.files;
    input.value = '';
    if (!file) return;
    if (!input.accept.split(',').includes(file.type) || file.size > 10 * 1024 ** 2) {
      status.textContent = 'Pilih gambar ' + hint;
      return;
    }
    dialog.inert = true;
    const image = new Image();
    image.src = URL.createObjectURL(file);
    try {
      await image.decode();
      if (dialog.open) preview(file);
    } catch {
      status.textContent = 'Gambar tidak dapat dibaca.';
    } finally {
      URL.revokeObjectURL(image.src);
      dialog.inert = false;
    }
  };

  dialog.querySelector('#cancel').onclick = () => dialog.close();
  dialog.onclose = () => preview(saved);
  apply.onclick = async () => {
    dialog.inert = true;
    try {
      await set(key, draft instanceof Blob ? { bytes: await draft.arrayBuffer(), type: draft.type } : draft);
      saved = draft;
      dialog.close();
    } catch {
      status.textContent = 'Gagal menyimpan. Periksa ruang penyimpanan browser.';
    } finally {
      dialog.inert = false;
    }
  };
}
