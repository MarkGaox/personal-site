"""Runs the two code blocks of the VAE article back to back and checks the printed values.

Needs PyTorch on CPU only; no GPU and no dataset:
    python scripts/check-vae-torch.py
The code is read from src/knowledge/vae-en/article.html, so the article and this check cannot drift apart.
"""
import html
import math
import pathlib
import re

import torch

article = pathlib.Path(__file__).resolve().parent.parent / "src/knowledge/vae-en/article.html"
blocks = [html.unescape(b) for b in re.findall(r"<pre class=\"code\"[^>]*><code>(.*?)</code></pre>", article.read_text(), re.S)]
assert len(blocks) == 2, f"expected 2 code blocks, found {len(blocks)}"
ns = {}
exec(blocks[0], ns)
exec(blocks[1], ns)

fails = 0


def check(name, got, want, tol=1e-5):
    global fails
    ok = abs(got - want) <= tol
    fails += not ok
    print(f"{'ok  ' if ok else 'FAIL'} {name}: got {got:.6f}, want {want}")


mu, logvar, x, eps = ns["mu"], ns["logvar"], ns["x"], ns["eps"]
check("reconstruction NLL", ns["recon"].item(), 2.198939)
check("prior KL", ns["kl"].item(), 0.818147)
check("loss", ns["loss"].item(), 3.017086)
check("mu.grad", mu.grad.item(), -0.6)
check("logvar.grad", logvar.grad.item(), 0.105)

# Independent check of the analytic KL.
q = torch.distributions.Normal(mu.detach(), torch.exp(0.5 * logvar.detach()))
p = torch.distributions.Normal(torch.zeros(1, 1), torch.ones(1, 1))
check("torch.distributions KL", torch.distributions.kl_divergence(q, p).item(), 0.818147)

# A second draw: eps = 2 lands below the negative log evidence.
loss2, recon2, kl2 = ns["vae_loss"](x, mu.detach(), logvar.detach(), torch.nn.Identity(), torch.tensor([[2.0]]))
check("eps=2 reconstruction NLL", recon2.item(), 0.918939)
check("eps=2 loss", loss2.item(), 1.737086)
assert loss2.item() < 1 + 0.5 * math.log(4 * math.pi)

# Batch-dimension reductions: sum over the entries of an example, mean over the batch.
xb = torch.zeros(8, 3, 64, 64)
mub, lvb = torch.zeros(8, 128), torch.zeros(8, 128)
dec = lambda z: torch.full((8, 3, 64, 64), 0.1)
lossb, reconb, klb = ns["vae_loss"](xb, mub, lvb, dec, torch.zeros(8, 128))
check("batch: recon sums 12,288 entries", reconb.item(), 12288 * 0.5 * (0.01 + math.log(2 * math.pi)), 1e-1)
check("batch: KL at the prior", klb.item(), 0.0)
assert lossb.dim() == 0

# train_step runs end to end on a tiny linear model.
torch.manual_seed(0)
enc_lin = torch.nn.Linear(1, 2)
encoder = lambda t: enc_lin(t).chunk(2, dim=1)
decoder = torch.nn.Linear(1, 1)
opt = torch.optim.SGD(list(enc_lin.parameters()) + list(decoder.parameters()), lr=0.01)
out = ns["train_step"](torch.tensor([[2.0]]), encoder, decoder, opt)
assert len(out) == 3 and all(math.isfinite(v) for v in out)
print("ok   train_step returns three finite floats")

print("\nall checks passed" if not fails else f"\n{fails} check(s) failed")
raise SystemExit(1 if fails else 0)
