// gerador.js - Gerador Procedural Expandido (Sem IA, Offline, Gabarito Exato)
window.VoltGerador = (function () {
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function round2(n) { return Math.round(n * 100) / 100; }

  const generators = {
    "1.01": () => {
      const a = randInt(1, 7), b = randInt(1, 6);
      return { fonte: "Gerador Procedural (Cálculo I)", enunciado: `Calcule lim (x -> ${a}) [ (x² - ${a*a}) / (x - ${a}) ] + ${b}.`, dica: "Fatore x² - a² = (x - a)(x + a).", gabarito: `x + ${a} em x=${a} dá ${2*a}; somando ${b}: ${2*a + b}.` };
    },
    "1.03": () => {
      const a = randInt(2, 6), b = randInt(1, 5), n = randInt(2, 4), x0 = randInt(1, 2);
      const inner = a * x0 + b, df = n * Math.pow(inner, n - 1) * a;
      return { fonte: "Gerador Procedural (Regra da Cadeia)", enunciado: `Dada f(x) = (${a}x + ${b})^${n}, determine f'(${x0}).`, dica: "f'(x) = n·(ax+b)^(n-1)·a.", gabarito: `f'(${x0}) = ${n*a}·(${inner})^${n-1} = ${df}.` };
    },
    "1.08": () => {
      const k = randInt(2, 6), c = randInt(1, 4);
      return { fonte: "Gerador Procedural (Integração)", enunciado: `Calcule a integral indefinida ∫ ${c*k}·e^(${k}x) dx.`, dica: "Substituição u = kx.", gabarito: `${c}·e^(${k}x) + C.` };
    },
    "1.13": () => {
      const l1 = randInt(-3, 5), l2 = randInt(-2, 6);
      return { fonte: "Gerador Procedural (MIT 18.06)", enunciado: `Uma matriz 2×2 tem tr(A) = ${l1+l2} e det(A) = ${l1*l2}. Quais os autovalores?`, dica: "λ² - tr(A)λ + det(A) = 0.", gabarito: `λ₁ = ${l1} e λ₂ = ${l2}.` };
    },
    "2.03": () => {
      const k = randInt(2, 8), y0 = randInt(2, 10) * 5;
      return { fonte: "Gerador Procedural (MIT 18.03)", enunciado: `Resolva dy/dt + ${k}y = 0 com y(0) = ${y0}. Qual o valor em t = 1/${k} s?`, dica: "y(t) = y(0)·e^(-kt).", gabarito: `y(1/${k}) = ${y0}·e^(-1) ≈ ${round2(y0 * Math.exp(-1))}.` };
    },
    "2.07": () => {
      const v = pick([12, 24, 36, 48, 120]), r1 = pick([100, 220, 330, 470, 1000]), r2 = pick([100, 330, 470, 680, 1000]);
      return { fonte: "Gerador Procedural (Sadiku)", enunciado: `Divisor de tensão: V = ${v} V, R1 = ${r1} Ω, R2 = ${r2} Ω. Calcule I (mA) e V sobre R2.`, dica: "V2 = V·R2/(R1+R2).", gabarito: `I = ${round2(v/(r1+r2)*1000)} mA | V2 = ${round2(v*r2/(r1+r2))} V.` };
    },
    "2.08": () => {
      const vth = pick([10, 15, 20, 30, 40]), rth = pick([4, 5, 8, 10, 20]);
      return { fonte: "Gerador Procedural (Thévenin)", enunciado: `Circuito com Vth = ${vth} V e Rth = ${rth} Ω. Qual RL maximiza a potência transferida e qual P_max?`, dica: "RL = Rth e P_max = Vth²/(4·Rth).", gabarito: `RL = ${rth} Ω | P_max = ${round2(vth*vth/(4*rth))} W.` };
    },
    "2.09": () => {
      const rK = pick([1, 2, 4.7, 10, 22]), cUf = pick([10, 22, 47, 100, 220]);
      const tau = round2(rK * cUf / 1000);
      return { fonte: "Gerador Procedural (Transiente RC)", enunciado: `RC série com R = ${rK} kΩ e C = ${cUf} µF. Calcule τ (s) e 5τ (s).`, dica: "τ = R·C (kΩ × µF = ms).", gabarito: `τ = ${tau} s | 5τ = ${round2(5*tau)} s.` };
    },
    "2.10": () => {
      const r = pick([3, 6, 8, 12, 30]), x = pick([4, 8, 6, 5, 40]);
      const z = round2(Math.sqrt(r*r + x*x)), ang = round2(Math.atan2(x, r)*180/Math.PI), fp = round2(r/z);
      return { fonte: "Gerador Procedural (Fasores CA)", enunciado: `Carga RL com Z = ${r} + j${x} Ω. Calcule |Z|, φ (graus) e fator de potência (FP).`, dica: "|Z|=√(R²+X²), FP=R/|Z|.", gabarito: `|Z| = ${z} Ω | φ = +${ang}° | FP = ${fp} indutivo.` };
    },
    "3.05": () => {
      const z0 = pick([50, 75]), zl = pick([100, 150, 200, 25]);
      const gamma = round2((zl - z0) / (zl + z0));
      const vswr = round2((1 + Math.abs(gamma)) / (1 - Math.abs(gamma)));
      return { fonte: "Gerador Procedural (Linhas de Transmissão)", enunciado: `Linha de ${z0} Ω terminada em ZL = ${zl} Ω. Calcule o coeficiente de reflexão Γ e o VSWR.`, dica: "Γ = (ZL-Z0)/(ZL+Z0), VSWR = (1+|Γ|)/(1-|Γ|).", gabarito: `Γ = ${gamma} | VSWR = ${vswr}:1.` };
    },
    "4.01": () => {
      const r1 = pick([1, 2, 10, 20]), rf = pick([10, 20, 47, 100]);
      const avInv = round2(-rf / r1), avNInv = round2(1 + rf / r1);
      return { fonte: "Gerador Procedural (Op-Amp)", enunciado: `Op-Amp ideal com R1 = ${r1} kΩ e Rf = ${rf} kΩ. Qual o ganho Av na configuração inversora e na não-inversora?`, dica: "Inversor: -Rf/R1 | Não-inversor: 1 + Rf/R1.", gabarito: `Inversor: ${avInv} V/V | Não-inversor: ${avNInv} V/V.` };
    },
    "4.02": () => {
      const beta = pick([50, 100, 150, 200]), ib = pick([10, 20, 30, 50]);
      const ic = round2(beta * ib / 1000), ie = round2((beta + 1) * ib / 1000);
      return { fonte: "Gerador Procedural (BJT)", enunciado: `BJT na região ativa com β = ${beta} e Ib = ${ib} µA. Determine Ic (mA) e Ie (mA).`, dica: "Ic = β·Ib, Ie = (β+1)·Ib.", gabarito: `Ic = ${ic} mA | Ie = ${ie} mA.` };
    },
    "4.03": () => {
      const av = pick([2, 4, 10, 20, 50, 100, 1000]);
      return { fonte: "Gerador Procedural (Controle / dB)", enunciado: `Amplificador com ganho de tensão Av = ${av} V/V. Converta para decibéis (dB).`, dica: "G_dB = 20·log₁₀(Av).", gabarito: `${round2(20 * Math.log10(av))} dB.` };
    },
    "4.04": () => {
      const vin = pick([12, 24, 36, 48]), d = pick([0.2, 0.25, 0.4, 0.5, 0.75]);
      return { fonte: "Gerador Procedural (Conversor Buck)", enunciado: `Conversor Buck ideal em CCM com Vin = ${vin} V e ciclo de trabalho D = ${d}. Calcule Vout.`, dica: "Vout = D · Vin.", gabarito: `Vout = ${round2(vin * d)} V.` };
    },
    "6.04": () => {
      const inv = pick([10000, 20000, 50000]), cf = Math.round(inv * pick([0.4, 0.45, 0.5])), tma = pick([10, 12, 15]);
      const i = tma / 100, pv = cf/(1+i) + cf/Math.pow(1+i,2) + cf/Math.pow(1+i,3), vpl = round2(pv - inv);
      return { fonte: "Gerador Procedural (Eng. Econômica)", enunciado: `Investimento de R$ ${inv.toLocaleString('pt-BR')} gera R$ ${cf.toLocaleString('pt-BR')}/ano por 3 anos (TMA = ${tma}% a.a.). Calcule o VPL.`, dica: "VPL = -I₀ + Σ FC_t/(1+TMA)^t.", gabarito: `VPL ≈ R$ ${vpl.toLocaleString('pt-BR')} (${vpl >= 0 ? 'VIÁVEL' : 'INVIÁVEL'}).` };
    }
  };

  return {
    generate: (id) => generators[id] ? generators[id]() : null,
    hasGenerator: (id) => !!generators[id]
  };
})();
