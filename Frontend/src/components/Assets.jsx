import { useState } from 'react';
import { readModel, surfaces } from '../three/importProduct';

const types = { model: 'glb,gltf', texture: 'png,jpg,jpeg', logo: 'png,jpg,jpeg' };
export default function Assets({ values: v, change }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function add(key, file) {
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      if (!types[key].split(',').includes(file.name.split('.').pop().toLowerCase()))
        throw Error('Choose a supported file.');
      if (file.size > (key === 'model' ? 15 : 4) * 1024 ** 2)
        throw Error('Use a model under 15 MB or an image under 4 MB.');
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const patch = { [key + 'Data']: data, [key + 'Name']: file.name };
      if (key === 'model') {
        const scene = await readModel(data);
        patch.materials = surfaces(scene).map((m, i) => m.name || 'Surface ' + (i + 1));
        patch.surface = 0;
        scene.traverse((o) => {
          o.geometry?.dispose();
          if (o.material)
            for (const m of [o.material].flat()) {
              m.map?.dispose();
              m.dispose();
            }
        });
      } else {
        const img = new Image();
        img.src = data;
        await img.decode();
        if (img.width * img.height > 16777216) throw Error('Use an image up to 16 megapixels.');
      }
      change(patch);
    } catch (e) {
      setMessage(e.message || 'Could not read this file. Try an embedded GLB or PNG.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset>
      <legend>Product files</legend>
      <small>
        Files stay in this browser and travel with your export. Use an uncompressed GLB or embedded glTF up to
        15 MB.
      </small>
      {Object.entries(types).map(([key, extensions]) => (
        <div key={key} className="field">
          <label>
            {{ model: '3D model', texture: 'Surface image', logo: 'Header logo' }[key]}
            <input
              type="file"
              disabled={busy}
              accept={extensions
                .split(',')
                .map((x) => '.' + x)
                .join(',')}
              onChange={(e) => {
                add(key, e.target.files[0]);
                e.target.value = '';
              }}
            />
          </label>
          {v[key + 'Data'] && (
            <button
              onClick={() =>
                change({
                  [key + 'Data']: '',
                  [key + 'Name']: '',
                  ...(key === 'model' ? { surface: 0, materials: [] } : {}),
                })
              }
            >
              Remove {v[key + 'Name']}
            </button>
          )}
        </div>
      ))}
      {v.modelData && v.materials.length > 0 && (
        <label className="field">
          Image material
          <select value={v.surface} onChange={(e) => change('surface', Number(e.target.value))}>
            {v.materials.map((m, i) => (
              <option key={i} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
      )}
      <small>
        {v.modelData && !v.materials.length
          ? 'This model has no UV-mapped surface.'
          : 'Use a PNG or JPG up to 4 MB. On built-in products the image replaces the printed label or main finish.'}
      </small>
      {(busy || message) && <p role="status">{busy ? 'Reading file…' : message}</p>}
    </fieldset>
  );
}
