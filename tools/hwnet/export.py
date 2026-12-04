import torch, numpy as np, base64, json
sd = torch.load('net.pt')
parts=[]; meta=[]
for name in ['c1','c2','c3','fc']:
    w=sd[name+'.weight'].numpy().astype(np.float32); b=sd[name+'.bias'].numpy().astype(np.float32)
    oc=w.shape[0]; wf=w.reshape(oc,-1)
    sc=np.abs(wf).max(1)/127.0; sc[sc==0]=1
    q=np.round(wf/sc[:,None]).clip(-127,127).astype(np.int8)
    meta.append({'n':name,'shape':list(w.shape)})
    parts.append((q.tobytes(), sc.astype(np.float32).tobytes(), b.tobytes()))
blob=b''.join(a+b_+c for a,b_,c in parts)
b64=base64.b64encode(blob).decode()
js='''/* ===== Mạng nhận dạng chữ số viết tay (CNN nhỏ, ~31 nghìn tham số, lượng tử hoá 8 bit) =====
   Huấn luyện trên bộ chữ số viết tay MNIST + chữ số kiểu viết Việt Nam (số 1 có móc, số 7 có gạch)
   + mẫu thật cắt từ phiếu của app. Chạy hoàn toàn trên máy, không gửi ảnh đi đâu. */
(function (root) {
  const META = %s;
  const B64 = '%s';
  let W = null;
  function load() {
    const bin = typeof atob === 'function' ? Uint8Array.from(atob(B64), c => c.charCodeAt(0)) : new Uint8Array(Buffer.from(B64, 'base64'));
    let o = 0; W = {};
    for (const m of META) {
      const oc = m.shape[0], per = m.shape.slice(1).reduce((a, b) => a * b, 1);
      const q = new Int8Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + oc * per)); o += oc * per;
      const sc = new Float32Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + oc * 4)); o += oc * 4;
      const b = new Float32Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + oc * 4)); o += oc * 4;
      const w = new Float32Array(oc * per);
      for (let i = 0; i < oc; i++) for (let j = 0; j < per; j++) w[i * per + j] = q[i * per + j] * sc[i];
      W[m.n] = { w, b, shape: m.shape };
    }
  }
  function conv(x, C, H, Wd, L, pad) {
    const [oc, ic, kh, kw] = L.shape, Ho = H + 2 * pad - kh + 1, Wo = Wd + 2 * pad - kw + 1;
    const y = new Float32Array(oc * Ho * Wo);
    for (let o = 0; o < oc; o++) for (let i = 0; i < Ho; i++) for (let j = 0; j < Wo; j++) {
      let s = L.b[o];
      for (let c = 0; c < ic; c++) for (let u = 0; u < kh; u++) {
        const yy = i + u - pad; if (yy < 0 || yy >= H) continue;
        for (let v = 0; v < kw; v++) {
          const xx = j + v - pad; if (xx < 0 || xx >= Wd) continue;
          s += x[(c * H + yy) * Wd + xx] * L.w[((o * ic + c) * kh + u) * kw + v];
        }
      }
      y[(o * Ho + i) * Wo + j] = s > 0 ? s : 0;
    }
    return { y, C: oc, H: Ho, W: Wo };
  }
  function pool(t) {
    const H = t.H >> 1, Wd = t.W >> 1, y = new Float32Array(t.C * H * Wd);
    for (let c = 0; c < t.C; c++) for (let i = 0; i < H; i++) for (let j = 0; j < Wd; j++) {
      const a = t.y, b = (c * t.H + 2 * i) * t.W + 2 * j;
      y[(c * H + i) * Wd + j] = Math.max(a[b], a[b + 1], a[b + t.W], a[b + t.W + 1]);
    }
    return { y, C: t.C, H, W: Wd };
  }
  // vào: Float32Array 784 (28×28, nét = 1, nền = 0); ra: xác suất 10 chữ số
  function predict(img) {
    if (!W) load();
    let t = pool(conv(img, 1, 28, 28, W.c1, 1));
    t = pool(conv(t.y, t.C, t.H, t.W, W.c2, 1));
    t = conv(t.y, t.C, t.H, t.W, W.c3, 0);
    const fc = W.fc, n = fc.shape[1], z = new Float32Array(10);
    for (let k = 0; k < 10; k++) { let s = fc.b[k]; for (let i = 0; i < n; i++) s += t.y[i] * fc.w[k * n + i]; z[k] = s; }
    const m = Math.max(...z); let sum = 0; for (let k = 0; k < 10; k++) { z[k] = Math.exp(z[k] - m); sum += z[k]; }
    for (let k = 0; k < 10; k++) z[k] /= sum;
    return z;
  }
  const HWNET = { predict };
  if (typeof module !== 'undefined') module.exports = HWNET; else root.HWNET = HWNET;
})(typeof window !== 'undefined' ? window : globalThis);
''' % (json.dumps(meta), b64)
open('/home/claude/repo/cham-trac-nghiem/src/hwnet.js','w').write(js)
print(len(blob), len(js))
