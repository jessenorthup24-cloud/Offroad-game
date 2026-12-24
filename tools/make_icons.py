"""App icons from two renders of the same truck, on black and on white (the difference gives the cut-out).
usage: make_icons.py BLACK.png WHITE.png OUTDIR"""
import sys, numpy as np, cv2
B, W = (cv2.imread(p).astype(np.float32) / 255 for p in sys.argv[1:3]); out = sys.argv[3]
a = np.clip(1 - (W - B).mean(2), 0, 1); rgb = np.where(a[..., None] > .02, B / np.maximum(a[..., None], .02), 0)
ys, xs = np.where(a > .3); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); print('truck box', x0, x1, y0, y1)
N = 1024
def back():
    v = np.linspace(0, 1, N)[:, None, None]; c = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (4, 2, 0)], np.float32)
    im = np.repeat(np.where(v < .62, c('8fa3a3') + (c('e8c08a') - c('8fa3a3')) * (v / .62) ** 1.3, c('e8c08a')), N, 1).astype(np.float32); x = np.arange(N)
    for base, amp, col, s in ((.50, .10, 'a98f6c', 1), (.60, .06, '6f5c43', 2)):
        r = np.random.default_rng(s); h = base * N + sum(amp * N / (k * 1.1) * np.sin(x / N * 6.283 * k * .9 + r.random() * 6.283) * .5 for k in (1, 2, 3, 5))
        m = np.clip(np.arange(N)[:, None] - h[None], 0, 1)[..., None]; im = im * (1 - m) + c(col) * m
    g = np.clip((np.arange(N) - .735 * N) / 3, 0, 1)[:, None, None]; mud = c('3a2c1e') + (c('1d1610') - c('3a2c1e')) * np.clip((v - .735) / .265, 0, 1); return im * (1 - g) + mud * g
def make(width, foot):
    im = back(); s = width * N / (x1 - x0 + 1); w, h = round((x1 - x0 + 1) * s), round((y1 - y0 + 1) * s); f = lambda q: cv2.resize(q[y0:y1 + 1, x0:x1 + 1], (w, h), interpolation=cv2.INTER_AREA)
    A, C = f(a), f(rgb); X = (N - w) // 2; Y = round(foot * N) - h; sh = np.zeros((N, N), np.float32); cv2.ellipse(sh, (N // 2 + 10, round(foot * N) - 14), (round(w * .52), round(N * .045)), 0, 0, 360, .75, -1); sh = cv2.GaussianBlur(sh, (0, 0), 16)[..., None]; im = im * (1 - sh)
    ya, yb = max(0, Y), min(N, Y + h); xa, xb = max(0, X), min(N, X + w); A = A[ya - Y:yb - Y, xa - X:xb - X, None]; im[ya:yb, xa:xb] = im[ya:yb, xa:xb] * (1 - A) + C[ya - Y:yb - Y, xa - X:xb - X] * A
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
full, mask = make(.90, .93), make(.68, .82)
r = np.zeros((N, N), np.uint8); q = 200; cv2.rectangle(r, (q, 0), (N - q, N), 255, -1); cv2.rectangle(r, (0, q), (N, N - q), 255, -1); [cv2.circle(r, (x, y), q, 255, -1, cv2.LINE_AA) for x in (q, N - q) for y in (q, N - q)]
rounded = np.dstack([full, r]); S = lambda im, n: cv2.resize(im, (n, n), interpolation=cv2.INTER_AREA)
for n in (192, 512): cv2.imwrite(f'{out}/icon-{n}.png', S(rounded, n)); cv2.imwrite(f'{out}/maskable-{n}.png', S(mask, n))
cv2.imwrite(f'{out}/apple-touch-icon.png', S(full, 180)); cv2.imwrite(f'{out}/favicon-48.png', S(rounded, 48))
