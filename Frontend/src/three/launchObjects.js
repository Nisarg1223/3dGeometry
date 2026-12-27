import * as T from 'three';
import { kit, PRODUCTS } from './scenes/launch';
import earbuds from './scenes/earbuds';
import dune from './scenes/dune';
const pi = Math.PI;
function print(lines, bg, fg, art) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 1024;
  const c = sheet.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1024, 1024);
  c.fillStyle = fg;
  c.textAlign = 'center';
  art?.(c);
  for (const [str, y, font] of lines) {
    c.font = font;
    c.fillStyle = fg;
    c.fillText(str, 512, y, 936);
  }
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({ map, roughness: 0.47 });
}
function studioObject(id, root, v) {
  const k = kit(root, v);
  const { body, accent, dark, steel, glow, glass, box, ring, cyl, add, lathe } = k;
  const { brand, primary } = v;
  const label = (w, h, m, x, y, z) => add(new T.PlaneGeometry(w, h), m, x, y, z);
  body.metalness = 0.29;
  accent.metalness = 0.38;
  const foil = new T.MeshStandardMaterial({ color: 0xe2ae61, roughness: 0.21, metalness: 0.82 });
  const ivory = new T.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.65 });
  const night = '#15171c';
  const frame = (x, y, z, r) => ring(r, 0.024, steel, x, y, z);
  const gold = (r, y) => (ring(r, 0.024, foil, 0, y).rotation.x = pi / 2);
  switch (id) {
    case 'edition-can':
    case 'can': {
      const citrus = id === 'edition-can';
      const paper = print(
        citrus
          ? [
              [brand, 532, 'italic 900 310px Georgia'],
              [v.flavour, 641, 'bold 52px Arial'],
              [v.volume, 944, '32px monospace'],
            ]
          : [
              [brand, 575, 'italic 1000 395px Arial'],
              [v.flavour, 691, 'bold 68px Arial'],
              [v.volume, 916, '36px monospace'],
            ],
        primary,
        citrus ? '#0a431f' : '#fff6c4',
        (c) => {
          if (citrus) {
            c.fillStyle = '#ffffba';
            c.beginPath();
            c.arc(512, 236, 149, 0, pi * 2);
            c.fill();
            for (let j = 0; j < 10; j++) {
              c.fillStyle = v.accent;
              c.beginPath();
              c.moveTo(512, 236);
              c.arc(512, 236, 132, (j * pi) / 5 + 0.04, ((j + 1) * pi) / 5 - 0.04);
              c.fill();
            }
            c.fillStyle = '#115d39';
            c.beginPath();
            c.ellipse(627, 93, 90, 31, -0.42, 0, 2 * pi);
            c.fill();
            for (let i = 0; i < 5; i++) {
              c.beginPath();
              c.moveTo(0, 741 + 28 * i);
              for (let j = 0; j < 1024; j += 4) c.lineTo(j, 741 + 28 * i + 26 * Math.sin(j * 0.012));
              c.strokeStyle = '#fff9ca';
              c.lineWidth = 14;
              c.stroke();
            }
          } else {
            c.fillStyle = '#8a053c';
            c.beginPath();
            for (let j = 0; j < 64; j++) {
              const a = (j * pi) / 32,
                r = j % 2 ? 320 : 460;
              c.lineTo(512 + Math.cos(a) * r, 484 + Math.sin(a) * r * 0.79);
            }
            c.fill();
            c.fillStyle = v.accent;
            for (let j = 0; j < 36; j++) {
              c.beginPath();
              c.arc((j * 211) % 1024, 65 + ((j * 147) % 895), 6 + (j % 4) * 4, 0, 2 * pi);
              c.fill();
            }
          }
        },
      );
      paper.metalness = 0.25;
      paper.roughness = 0.27;
      const beads = new T.InstancedMesh(
        new T.SphereGeometry(1, 8, 6),
        new T.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.32,
          roughness: 0.07,
          metalness: 0.48,
        }),
        166,
      );
      const droplet = new T.Object3D();
      for (let i = 0; i < beads.count; i++) {
        const a = i * 2.39996,
          r = 0.009 + 0.026 * (Math.sin(i * 7.34) * 0.5 + 0.5) ** 3;
        droplet.position.set(
          0.888 * Math.sin(a),
          (((i * 73) % 167) / 167) * 2.89 - 1.445,
          0.888 * Math.cos(a),
        );
        droplet.scale.set(r, r * 1.25, r);
        droplet.updateMatrix();
        beads.setMatrixAt(i, droplet.matrix);
      }
      root.add(beads);
      paper.map.wrapS = T.RepeatWrapping;
      paper.map.repeat.x = 2;
      paper.map.offset.x = id === 'can' ? 0.61 : 0.49;
      cyl(0.89, 2.94, paper);
      for (const side of [-1, 1]) {
        cyl(side > 0 ? 0.75 : 0.89, 0.22, steel, 0, 1.58 * side, 0, side > 0 ? 0.89 : 0.75);
        ring(0.74, 0.047, steel, 0, 1.7 * side).rotation.x = pi / 2;
        ring(0.64, 0.014, dark, 0, 1.696 * side).rotation.x = pi / 2;
      }
      const tab = ring(0.15, 0.055, steel, 0, 1.74, 0.15);
      tab.rotation.x = pi / 2;
      tab.scale.y = 1.6;
      cyl(0.08, 0.07, dark, 0, 1.73);
      cyl(0.2, 0.014, dark, 0, 1.697, -0.36);
      const spray = new T.InstancedMesh(new T.SphereGeometry(0.045, 8, 6), accent, 64);
      spray.frustumCulled = false;
      root.add(spray);
      return (p, open = 0) => {
        const burst = Math.max(open, Math.max(0, 1 - Math.abs(p - 4)));
        tab.rotation.x = pi / 2 - 1.23 * burst;
        tab.position.y = 1.74 + 0.19 * burst;
        spray.visible = burst > 0;
        for (let i = 0; i < spray.count && burst > 0; i++) {
          const a = 2.4 * i,
            r = burst * (0.3 + (i % 13) * 0.09);
          droplet.position.set(
            r * Math.cos(a),
            1.7 + burst * (1.65 - (i % 7) * 0.16) - burst * burst * 0.83,
            r * Math.sin(a) - 0.36,
          );
          droplet.scale.setScalar(burst * (0.4 + (i % 5) * 0.25));
          droplet.updateMatrix();
          spray.setMatrixAt(i, droplet.matrix);
        }
        spray.instanceMatrix.needsUpdate = true;
      };
    }
    case 'headset': {
      box(3.42, 1.65, 1.19, body, 0, 0, 0, 0.53);
      const visor = new T.MeshPhysicalMaterial({
        color: 0x08150e,
        roughness: 0.16,
        metalness: 0.42,
        clearcoat: 1,
      });
      box(3.31, 1.5, 0.53, visor, 0, 0, 0.47, 0.25);
      for (const x of [-1, 1]) {
        box(0.54, 0.038, 0.045, glow, x * 1.02, 0.47, 0.74, 0.018);
        for (let i = 0; i < 3; i++)
          cyl(0.052, 0.05, dark, x * (0.9 + i * 0.15), -0.43, 0.733).rotation.x = pi / 2;
        cyl(0.28, 0.25, steel, x * 1.68, 0.06, -0.04).rotation.z = pi / 2;
        ring(0.38, 0.125, dark, x * 0.67, 0, -0.65);
        ring(0.277, 0.024, accent, x * 0.67, 0, -0.68);
        add(new T.CircleGeometry(0.276, 48), visor, x * 0.67, 0, -0.68).rotation.y = pi;
      }
      k.tube(
        [
          [-1.7, 0, 0],
          [-1.76, 0.05, -1.33],
          [0, 0.24, -2.68],
          [1.76, 0.05, -1.33],
          [1.7, 0, 0],
        ],
        0.16,
        dark,
      );
      box(1.66, 0.6, 0.32, body, 0, 0.22, -2.61, 0.14);
      label(1.06, 0.235, print([[brand, 684, 'bold 314px Arial']], '#06100b', v.accent), 0, 0, 0.741);
      break;
    }
    case 'edition-camera': {
      box(3.8, 2.25, 1.1, dark, 0, 0, 0, 0.19);
      for (const y of [-1, 1]) box(3.82, 0.32, 1.13, steel, 0, y, 0, 0.11);
      box(1.05, 0.47, 0.9, steel, 0, 1.22, 0);
      box(0.72, 0.33, 0.12, dark, 0, 1.24, 0.46);
      box(0.52, 0.22, 0.07, glass, 0, 1.24, 0.53);
      box(0.58, 1.49, 0.38, body, -1.47, 0, 0.58, 0.12);
      for (let i = 0; i < 11; i++) box(0.42, 0.025, 0.03, dark, -1.47, 0.6 - i * 0.12, 0.77);
      for (const x of [-1.26, 1.26]) cyl(0.32, 0.24, steel, x, 1.25);
      cyl(0.19, 0.09, body, -1.26, 1.4);
      label(0.94, 0.27, print([[brand, 690, 'bold 336px Arial']], night, 'white'), 1.32, 0.57, 0.56);
      const lensStart = root.children.length;
      for (let i = 0; i < 6; i++) {
        const r = 0.94 - 0.065 * i,
          z = 0.68 + i * 0.117;
        cyl(r, 0.21, i % 2 ? dark : steel, 0, -0.1, z).rotation.x = pi / 2;
        frame(0, -0.1, z + 0.1, r);
      }
      const tint = new T.MeshPhysicalMaterial({
        color: 0x19246f,
        metalness: 0.6,
        roughness: 0.13,
        clearcoat: 1,
      });
      add(new T.SphereGeometry(0.52, 48, 32), tint, 0, -0.1, 1.36).scale.z = 0.3;
      ring(0.56, 0.035, body, 0, -0.1, 1.4);
      const plates = root.children.slice(lensStart).map((o) => [o, o.position.z]);
      return (p, extend = 0) => {
        const rack = Math.max(extend, Math.max(0, 1 - Math.abs(p - 3)));
        plates.forEach(([o, z], i) => {
          o.position.z = z + Math.floor(i / 2) * rack * 0.16;
        });
      };
    }
    case 'edition-bottle': {
      glass.opacity = 0.42;
      box(2.4, 2.75, 1.4, glass, 0, -0.45, 0, 0.28);
      box(2.18, 2.35, 1.2, body, 0, -0.49, 0, 0.18);
      cyl(0.45, 0.25, foil, 0, 1);
      const cap = cyl(0.61, 0.88, dark, 0, 1.57);
      gold(0.62, 1.19);
      label(
        1.54,
        1.6,
        print(
          [
            [brand, 470, 'italic 272px Georgia'],
            ['Nº 03', 634, '67px Georgia'],
            ['EAU DE PARFUM', 884, '39px monospace'],
          ],
          '#fff3db',
          primary,
        ),
        0,
        -0.43,
        0.711,
      );
      return (p, lift = 0) => {
        cap.position.y = 1.57 + 0.66 * Math.max(lift, 0, 1 - Math.abs(p - 3));
        cap.rotation.y = lift * pi;
      };
    }
    case 'edition-keys': {
      box(4.6, 0.38, 2.06, body, 0, -0.17, 0, 0.15);
      box(4.45, 0.16, 1.93, dark);
      const caps = [];
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 12; i++) {
          if (j === 4 && [3, 4, 5, 7, 8, 9].includes(i)) continue;
          const wide = j === 4 && (i === 2 || i === 6);
          const x = (i - 5.5 + (wide ? 1.5 : 0)) * 0.36,
            z = (j - 2) * 0.38;
          box(0.1, 0.31, 0.12, accent, x, 0.16, z);
          const cap = box(
            wide ? 1.39 : 0.33,
            0.24,
            0.35,
            i === 0 || wide ? accent : i === 11 ? body : ivory,
            x,
            0.24,
            z,
            0.038,
          );
          caps.push({ cap, i, j });
        }
      return (p, lift = 0) =>
        caps.forEach(({ cap, i, j }) => {
          cap.position.y =
            0.24 +
            lift * (0.3 + 0.15 * (4 - j)) +
            Math.max(0, 1 - Math.abs(p - 1.55 - j * 0.08) * 3) * 0.65 +
            0.4 * Math.max(0, 1 - Math.abs(p - 3)) * Math.pow(Math.sin(p * 5 + i * 0.21 + j * 0.42), 2);
        });
    }
    case 'edition-vinyl': {
      cyl(1.92, 0.11, dark).rotation.x = pi / 2;
      const groove = new T.MeshStandardMaterial({ color: 0x37343f, roughness: 0.25, metalness: 0.74 });
      for (let i = 0; i < 60; i++) ring(0.68 + i * 0.02, i % 20 === 0 ? 0.015 : 0.005, groove, 0, 0, 0.059);
      const center = print(
        [
          [brand, 409, 'italic bold 224px Georgia'],
          ['A   /   33⅓', 743, '68px monospace'],
        ],
        primary,
        '#fff4db',
      );
      add(new T.CircleGeometry(0.66, 96), center, 0, 0, 0.067);
      cyl(0.047, 0.18, steel).rotation.x = pi / 2;
      const cover = new T.Group();
      root.add(cover);
      box(3.92, 3.92, 0.075, body, 0, 0, 0, 0.02, cover);
      const art = print(
        [
          [brand, 206, 'italic 155px Georgia'],
          ['FIELD RECORDINGS', 933, '34px monospace'],
        ],
        v.accent,
        night,
        (c) => {
          for (let i = 0; i < 90; i++) {
            c.fillRect(
              44 + i * 10.5,
              544 - Math.sin(i * 0.07) ** 2 * 226,
              6,
              48 + Math.sin(i * 0.07) ** 2 * 418,
            );
          }
        },
      );
      add(new T.PlaneGeometry(3.91, 3.91), art, 0, 0, 0.05, cover);
      return (p) => {
        cover.position.set(-0.65 - p * 0.42, 0, -0.12);
        cover.rotation.z = -0.12;
        cover.visible = p < 1.4;
        root.children.forEach((o) => {
          if (o !== cover && o.material === center) o.rotation.z = p * pi * 2;
        });
      };
    }
    case 'edition-speaker': {
      box(3.5, 2.38, 1.38, body, 0, 0, 0, 0.64);
      box(3.15, 2.04, 0.24, dark, 0, 0, 0.64, 0.11);
      const mesh = new T.InstancedMesh(new T.CircleGeometry(0.039, 8), body, 28 * 17);
      for (let i = 0; i < 28; i++)
        for (let j = 0; j < 17; j++)
          mesh.setMatrixAt(
            i * 17 + j,
            new T.Matrix4().makeTranslation((i - 13.5) * 0.108, (j - 8) * 0.115, 0.765),
          );
      root.add(mesh);
      box(1.14, 0.37, 0.08, accent, 0, 0, 0.78, 0.04);
      label(1.06, 0.33, print([[brand, 688, 'bold 278px Arial']], v.accent, night), 0, 0, 0.827);
      for (let i = -1; i <= 1; i++) cyl(0.14, 0.09, ivory, i * 0.45, 1.2);
      box(0.46, 0.18, 0.08, dark, 0, -0.4, -0.7, 0.05);
      break;
    }
    case 'edition-book': {
      box(2.69, 3.6, 0.44, ivory, 0, 0, 0, 0.025);
      for (let i = 0; i < 22; i++) box(0.015, 3.57, 0.007, steel, 1.345, 0, (i - 11) * 0.019, 0);
      box(0.19, 3.72, 0.55, body, -1.32, 0, 0);
      box(2.79, 3.73, 0.06, body, 0, 0, -0.25);
      const cover = new T.Group();
      root.add(cover);
      cover.position.set(-1.31, 0, 0.26);
      box(2.75, 3.73, 0.05, body, 1.31, 0, 0, 0.015, cover);
      const art = print(
        [
          [brand, 212, 'bold 249px Georgia'],
          ['DESIGN ANNUAL   /   01', 938, '47px monospace'],
        ],
        primary,
        '#fff3d9',
        (c) => {
          c.font = 'italic 735px Georgia';
          c.fillStyle = night;
          c.fillText('Aa', 486, 815, 972);
        },
      );
      add(new T.PlaneGeometry(2.73, 3.7), art, 1.31, 0, 0.03, cover);
      label(
        2.5,
        3.4,
        print(
          [
            ['Specimen', 221, 'italic 150px Georgia'],
            ['R', 787, 'bold 750px Georgia'],
          ],
          '#fff5dc',
          primary,
        ),
        0,
        0,
        0.224,
      );
      return (p) => {
        cover.rotation.y = -1.48 * Math.max(0, 1 - Math.abs(p - 3));
      };
    }
    case 'edition-lamp': {
      cyl(0.91, 0.23, steel, 0, -1.5);
      cyl(0.146, 1.9, foil, 0, -0.53);
      const dome = new T.MeshStandardMaterial({ color: 0xffeedb, emissive: v.accent, side: T.DoubleSide });
      add(new T.SphereGeometry(1.49, 64, 32, 0, 2 * pi, 0, pi / 2), dome, 0, 0.2);
      gold(1.48, 0.19);
      const light = new T.PointLight(v.accent, 3, 5);
      light.position.y = 0.04;
      root.add(light);
      return (p) => {
        dome.emissiveIntensity = 0.16 + 0.66 * Math.sin(p * 0.62) ** 2;
        light.intensity = 1 + p * 1.4;
      };
    }
    case 'edition-watchface': {
      box(1.375, 5.06, 0.27, body, 0, 0, -0.32, 0.125);
      for (let i = 0; i < 5; i++) box(0.36, 0.105, 0.028, dark, 0, -1.42 - 0.22 * i, -0.175, 0.01);
      cyl(1.22, 0.49, steel).rotation.x = pi / 2;
      cyl(1.14, 0.51, dark).rotation.x = pi / 2;
      ring(1.04, 0.026, body, 0, 0, 0.267);
      cyl(0.17, 0.24, body, 1.21, 0.14).rotation.z = pi / 2;
      const dial = print(
        [
          ['PACE', 312, 'bold 77px monospace'],
          ['04:36', 616, 'bold 261px Arial'],
          ['MIN / KM', 781, '63px monospace'],
        ],
        night,
        'white',
      );
      add(new T.CircleGeometry(0.92, 80), dial, 0, 0, 0.272);
      const hand = add(new T.TorusGeometry(0.988, 0.046, 12, 64, 4.6), glow, 0, 0, 0.29);
      return (p) => {
        hand.rotation.z = -p * 2;
      };
    }
    case 'edition-cup': {
      body.metalness = 0.06;
      body.roughness = 0.46;
      body.side = T.DoubleSide;
      lathe(
        [
          [0, -1.4],
          [0.89, -1.4],
          [1.11, -1.32],
          [1.22, -0.92],
          [1.3, 1.16],
          [1.27, 1.22],
          [1.175, 1.19],
          [1.08, -0.94],
          [0, -1.06],
        ],
        body,
      );
      ring(0.745, 0.148, body, 1.29, 0.04).scale.y = 1.17;
      ring(1.23, 0.038, ivory, 0, 1.195).rotation.x = pi / 2;
      cyl(0.89, 0.12, ivory, 0, -1.4);
      const liquid = cyl(
        1.16,
        0.05,
        new T.MeshStandardMaterial({ color: 0x441707, roughness: 0.18 }),
        0,
        0.9,
      );
      return (p) => {
        liquid.position.y = 0.8 + 0.22 * Math.cos(p * 1.52);
      };
    }
    default: {
      PRODUCTS[id](k);
      if (id === 'serum' || id === 'bottle') {
        const decal = print(
          [
            [brand, 496, 'bold 230px Arial'],
            [id === 'bottle' ? 'INSULATED STEEL' : 'DAILY SERUM', 691, '63px monospace'],
          ],
          primary,
          id === 'serum' ? night : '#fff2dc',
        );
        const radius = id === 'serum' ? 1.009 : 0.927;
        add(
          new T.CylinderGeometry(radius, radius, 1.22, 48, 1, true, -0.74, 1.48),
          decal,
          0,
          id === 'serum' ? -0.59 : -0.11,
        );
      }
      if (id === 'smartspeaker') {
        const weave = new T.InstancedMesh(new T.SphereGeometry(0.024, 5, 4), body, 16 * 144);
        const dot = new T.Object3D();
        for (let i = 0; i < weave.count; i++) {
          const a = (((i % 144) + (Math.floor(i / 144) % 2) * 0.5) * pi) / 72;
          dot.position.set(1.356 * Math.cos(a), -0.94 + 0.12 * Math.floor(i / 144), 1.356 * Math.sin(a));
          dot.scale.y = 1.85;
          dot.updateMatrix();
          weave.setMatrixAt(i, dot.matrix);
        }
        root.add(weave);
        return (p, pulse = 0) => {
          weave.scale.x = weave.scale.z = 1 + 0.025 * (pulse + Math.sin(p * pi * 6) ** 2);
        };
      }
      if (id === 'smartwatch') {
        const time = label(
          1.12,
          0.31,
          print([['09 : 41', 750, 'bold 286px monospace']], night, '#ffffff'),
          0,
          0.79,
          0.335,
        );
        for (let i = 0; i < 5; i++) box(0.27, 0.093, 0.04, dark, 0, -1.38 - i * 0.23, -0.034, 0.018);
        const dial = add(new T.TorusGeometry(0.61, 0.066, 12, 80, 1.8), steel, 0, 0, 0.37);
        const afterDark = label(
          1.12,
          0.31,
          print([['21 : 41', 750, 'bold 286px monospace']], night, '#9bdcff'),
          0,
          0.79,
          0.335,
        );
        return (p, nightMode = 0) => {
          afterDark.visible = nightMode > 0.5 || p > 3.5;
          time.visible = !afterDark.visible;
          dial.material.color.set(afterDark.visible ? '#80c1ff' : '#cfd3da');
          dial.rotation.z = p * 2 + nightMode * pi;
        };
      }
      if (id === 'controller') {
        for (const sign of [-1, 1]) {
          box(0.82, 0.18, 0.61, dark, sign * 1.03, 0.86, -0.02, 0.078);
          ring(0.245, 0.027, steel, sign * 0.65, -0.25, 0.66);
        }
        box(0.98, 0.49, 0.09, dark, 0, 0.36, 0.35, 0.04);
        box(0.79, 0.023, 0.04, glow, 0, 0.57, 0.4, 0.008);
        for (let i = 0; i < 5; i++)
          cyl(0.024, 0.06, steel, -0.12 + i * 0.06, -0.05, 0.37).rotation.x = pi / 2;
        const sticks = root.children.slice(3, 7);
        return (p) =>
          sticks.forEach((stick, i) => {
            stick.rotation.y = 0.35 * Math.sin(p * 3 + (i > 1 ? pi : 0));
          });
      }
      if (id === 'lipstick') {
        const lid = root.children.at(-1);
        return (p) => {
          lid.position.y = -0.8 + 0.63 * Math.max(0, 1 - Math.abs(p - 4));
          lid.rotation.z = -0.12 - 0.22 * Math.sin(p * 0.7);
        };
      }
      if (id === 'smartspeaker') {
        const arc = add(new T.TorusGeometry(0.705, 0.057, 12, 90, 2.6), steel, 0, 1.47);
        arc.rotation.x = pi / 2;
        return (p) => {
          arc.rotation.z = 1.8 * p;
        };
      }
    }
  }
}
export function buildProduct(id, root, world, scene, v) {
  if (id === 'earbuds') {
    const audio = earbuds({ root, world, v });
    return (p) =>
      audio.update(p * 1.7, {
        ...v,
        lid: v.lid * (0.52 + 0.48 * Math.sin(0.68 * p)),
        lift: v.lift + 0.28 * Math.sin(p * 1.18),
      });
  }
  if (id === 'dune') {
    dune({ root, world, scene, v });
    root.children[1].material.opacity = 0.93;
    root.children[0].material.transmission = 0.78;
    const tag = new T.Mesh(
      new T.PlaneGeometry(1.3, 0.38),
      print([[v.brand, 738, '240px Georgia']], v.horizon, '#592609'),
    );
    tag.position.set(0, 0.17, 0.565);
    root.add(tag);
    world.children[1].position.y = -5.2;
    return;
  }
  return studioObject(id, root, v);
}
