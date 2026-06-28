/* js/math.js — Math groups, KaTeX rendering, palette system */
'use strict';

(function () {
  const SSSJ = window.SSSJ;

  // ── Math symbol data ─────────────────────────────────────────
  const MATH_GROUPS = {
    ops: {
      title: 'Operations',
      symbols: [
        { key:'A', display:'+',       latex:'+',                      name:'Plus',         tip:'Use for addition.' },
        { key:'B', display:'−',       latex:'-',                      name:'Minus',        tip:'Use for subtraction.' },
        { key:'C', display:'×',       latex:'\\times',               name:'Times',        tip:'Multiplication sign.' },
        { key:'D', display:'÷',       latex:'\\div',                 name:'Divide',       tip:'Division sign.' },
        { key:'E', display:'±',       latex:'\\pm',                  name:'Plus-minus',   tip:'Use for ± error or roots.' },
        { key:'F', display:'√a',      latex:'\\sqrt{a}',             name:'Square root',  tip:'Replace a with the radicand.' },
        { key:'G', display:'ⁿ√a',     latex:'\\sqrt[n]{a}',          name:'nth root',     tip:'Replace n with the index.' },
        { key:'H', display:'|a|',     latex:'\\lvert a \\rvert',     name:'Absolute value', tip:'Modulus of a.' },
        { key:'I', display:'a/b',     latex:'\\frac{a}{b}',          name:'Fraction',     tip:'Tab moves between numerator and denominator.', placeholder: true },
        { key:'J', display:'xⁿ',      latex:'x^{n}',                 name:'Power',        tip:'Replace n with the exponent.' },
        { key:'K', display:'n!',      latex:'n!',                    name:'Factorial',    tip:'Exclamation mark for factorial.' },
        { key:'L', display:'ⁿCᵣ',     latex:'\\binom{n}{r}',         name:'Combination', tip:'n choose r, inline form.' },
        { key:'M', display:'Σ',       latex:'\\sum',                 name:'Sigma / Sum',  tip:'Summation symbol.' },
        { key:'N', display:'a:b',     latex:'a : b',                 name:'Ratio',        tip:'Ratio of a to b.' },
      ]
    },
    misc: {
      title: 'Miscellaneous',
      symbols: [
        { key:'A', display:'=',  latex:'=',           name:'Equals',          tip:'Equality.' },
        { key:'B', display:'<',  latex:'<',           name:'Less than',       tip:'Strict inequality.' },
        { key:'C', display:'>',  latex:'>',           name:'Greater than',    tip:'Strict inequality.' },
        { key:'D', display:'≡',  latex:'\\equiv',     name:'Equivalent',      tip:'Identity / congruence.' },
        { key:'E', display:'≈',  latex:'\\approx',    name:'Approx equal',    tip:'Approximately equals.' },
        { key:'F', display:'∝',  latex:'\\propto',    name:'Proportional',    tip:'Proportional to.' },
        { key:'G', display:'≤',  latex:'\\leq',       name:'Less or equal',   tip:'Less than or equal to.' },
        { key:'H', display:'≥',  latex:'\\geq',       name:'Greater or equal',tip:'Greater than or equal to.' },
        { key:'I', display:'≠',  latex:'\\neq',       name:'Not equal',       tip:'Does not equal.' },
        { key:'J', display:'∞',  latex:'\\infty',     name:'Infinity',        tip:'Used in limits and ranges.' },
        { key:'K', display:'∴',  latex:'\\therefore', name:'Therefore',       tip:'Three dots — therefore.' },
        { key:'L', display:'∵',  latex:'\\because',   name:'Because',         tip:'Inverted therefore — because.' },
        { key:'M', display:'⟹',  latex:'\\implies',   name:'Implies',         tip:'Logical implication.' },
        { key:'N', display:'⟺',  latex:'\\iff',       name:'If and only if',  tip:'Biconditional.' },
      ]
    },
    fx: {
      title: 'Functions & Calculus',
      symbols: [
        { key:'A', display:'f(x)',    latex:'f(x)',              name:'Function f(x)',    tip:'Standard function notation.' },
        { key:'B', display:'f⁻¹',    latex:'f^{-1}',            name:'Inverse function', tip:'Inverse of f.' },
        { key:'C', display:'g∘f',    latex:'g \\circ f',        name:'Composition',      tip:'g composed with f.' },
        { key:'D', display:'lim',    latex:'\\lim_{x \\to a}',  name:'Limit',            tip:'Limit as x approaches a.' },
        { key:'E', display:'dy/dx',  latex:'\\frac{dy}{dx}',    name:'Derivative',       tip:'First derivative of y w.r.t. x.' },
        { key:'F', display:'d²y/dx²',latex:'\\frac{d^2y}{dx^2}',name:'2nd Derivative',  tip:'Second derivative.' },
        { key:'G', display:"f′(x)",  latex:"f'(x)",             name:'f prime',          tip:'Leibniz prime notation.' },
        { key:'H', display:'f″(x)',  latex:"f''(x)",            name:'f double prime',   tip:'Second prime notation.' },
        { key:'I', display:'f⁽ⁿ⁾(x)',latex:'f^{(n)}(x)',        name:'nth derivative',   tip:'General nth derivative.' },
        { key:'J', display:'∫y dx',  latex:'\\int y \\, dx',    name:'Integral',         tip:'Indefinite integral.' },
        { key:'K', display:'∫ₐᵇ',    latex:'\\int_a^b y \\, dx',name:'Definite integral',tip:'Integral from a to b.' },
        { key:'L', display:'Δx',     latex:'\\Delta x',         name:'Delta x',          tip:'Change in x.' },
        { key:'M', display:'δx',     latex:'\\delta x',         name:'Small delta x',    tip:'Small change / variation.' },
        { key:'N', display:'ẋ',      latex:'\\dot{x}',          name:'x dot',            tip:'First time derivative.' },
        { key:'O', display:'ẍ',      latex:'\\ddot{x}',         name:'x double dot',     tip:'Second time derivative.' },
      ]
    },
    exp: {
      title: 'Exponential & Log',
      symbols: [
        { key:'A', display:'eˣ',      latex:'e^{x}',      name:'Exponential',       tip:'e to the power x.' },
        { key:'B', display:'exp(x)',  latex:'\\exp(x)',   name:'exp notation',      tip:'Alternative to eˣ.' },
        { key:'C', display:'logₐx',  latex:'\\log_a x',  name:'Log base a',        tip:'Logarithm to base a.' },
        { key:'D', display:'ln x',   latex:'\\ln x',     name:'Natural log',       tip:'Log to base e.' },
        { key:'E', display:'lg x',   latex:'\\lg x',     name:'Common log',        tip:'Log to base 10 (lg or log₁₀).' },
      ]
    },
    trig: {
      title: 'Trigonometry',
      symbols: [
        { key:'A', display:'sin',      latex:'\\sin',                name:'Sine',            tip:'Sine function.' },
        { key:'B', display:'cos',      latex:'\\cos',                name:'Cosine',          tip:'Cosine function.' },
        { key:'C', display:'tan',      latex:'\\tan',                name:'Tangent',         tip:'Tangent function.' },
        { key:'D', display:'cosec',    latex:'\\csc',                name:'Cosecant',        tip:'1/sin.' },
        { key:'E', display:'sec',      latex:'\\sec',                name:'Secant',          tip:'1/cos.' },
        { key:'F', display:'cot',      latex:'\\cot',                name:'Cotangent',       tip:'1/tan.' },
        { key:'G', display:'sin⁻¹',   latex:'\\sin^{-1}',          name:'Arcsin',          tip:'Inverse sine.' },
        { key:'H', display:'cos⁻¹',   latex:'\\cos^{-1}',          name:'Arccos',          tip:'Inverse cosine.' },
        { key:'I', display:'tan⁻¹',   latex:'\\tan^{-1}',          name:'Arctan',          tip:'Inverse tangent.' },
        { key:'J', display:'cosec⁻¹', latex:'\\csc^{-1}',          name:'Arccosec',        tip:'Inverse cosecant.' },
        { key:'K', display:'sec⁻¹',   latex:'\\sec^{-1}',          name:'Arcsec',          tip:'Inverse secant.' },
        { key:'L', display:'cot⁻¹',   latex:'\\cot^{-1}',          name:'Arccot',          tip:'Inverse cotangent.' },
        { key:'M', display:'°',        latex:'^\\circ',              name:'Degrees',         tip:'Degree symbol.' },
        { key:'N', display:'π',        latex:'\\pi',                 name:'Pi',              tip:'Mathematical constant π.' },
        { key:'O', display:'Rsin(θ±α)',latex:'R\\sin(\\theta \\pm \\alpha)', name:'R sin form', tip:'Auxiliary angle form.' },
        { key:'P', display:'Rcos(θ±α)',latex:'R\\cos(\\theta \\pm \\alpha)', name:'R cos form', tip:'Auxiliary angle form.' },
        { key:'Q', display:'sin 2A',   latex:'\\sin 2A',             name:'sin double angle',tip:'Double angle: sin 2A = 2sinAcosA.' },
        { key:'R', display:'cos 2A',   latex:'\\cos 2A',             name:'cos double angle',tip:'Double angle identity.' },
        { key:'S', display:'tan 2A',   latex:'\\tan 2A',             name:'tan double angle',tip:'Double angle identity.' },
        { key:'T', display:'sin(A±B)', latex:'\\sin(A \\pm B)',      name:'sin compound',   tip:'Compound angle formula.' },
        { key:'U', display:'cos(A±B)', latex:'\\cos(A \\pm B)',      name:'cos compound',   tip:'Compound angle formula.' },
        { key:'V', display:'tan(A±B)', latex:'\\tan(A \\pm B)',      name:'tan compound',   tip:'Compound angle formula.' },
      ]
    },
    set: {
      title: 'Set Notation',
      symbols: [
        { key:'A', display:'∈',   latex:'\\in',           name:'Element of',        tip:'Is a member of the set.' },
        { key:'B', display:'∉',   latex:'\\notin',        name:'Not element of',    tip:'Is not a member.' },
        { key:'C', display:'∅',   latex:'\\emptyset',     name:'Empty set',         tip:'The empty / null set.' },
        { key:'D', display:'ε',   latex:'\\varepsilon',   name:'Epsilon',           tip:'Small positive number.' },
        { key:'E', display:"A′",  latex:"A'",             name:'Complement',        tip:'Set complement of A.' },
        { key:'F', display:'ℤ',   latex:'\\mathbb{Z}',    name:'Integers',          tip:'All integers.' },
        { key:'G', display:'ℚ',   latex:'\\mathbb{Q}',    name:'Rationals',         tip:'All rational numbers.' },
        { key:'H', display:'ℝ',   latex:'\\mathbb{R}',    name:'Reals',             tip:'All real numbers.' },
        { key:'I', display:'ℂ',   latex:'\\mathbb{C}',    name:'Complex',           tip:'All complex numbers.' },
        { key:'J', display:'⊆',   latex:'\\subseteq',     name:'Subset or equal',   tip:'A ⊆ B: A is a subset of B.' },
        { key:'K', display:'⊂',   latex:'\\subset',       name:'Proper subset',     tip:'A ⊂ B: A is a proper subset.' },
        { key:'L', display:'∪',   latex:'\\cup',          name:'Union',             tip:'A ∪ B: all elements in A or B.' },
        { key:'M', display:'∩',   latex:'\\cap',          name:'Intersection',      tip:'A ∩ B: elements in both.' },
        { key:'N', display:'[a,b]',latex:'[a, b]',        name:'Closed interval',   tip:'Includes both endpoints.' },
        { key:'O', display:'(a,b)',latex:'(a, b)',         name:'Open interval',     tip:'Excludes both endpoints.' },
        { key:'P', display:'[a,b)',latex:'[a, b)',         name:'Half-open [a,b)',   tip:'Includes a, excludes b.' },
        { key:'Q', display:'(a,b]',latex:'(a, b]',        name:'Half-open (a,b]',  tip:'Excludes a, includes b.' },
      ]
    },
    vec: {
      title: 'Vectors & Matrices',
      symbols: [
        { key:'A', display:'a',      latex:'\\mathbf{a}',       name:'Vector a',        tip:'Bold letter for vector.' },
        { key:'B', display:'AB→',    latex:'\\overrightarrow{AB}', name:'Vector AB',    tip:'Vector from A to B.' },
        { key:'C', display:'â',      latex:'\\hat{a}',           name:'Unit vector â',  tip:'Hat notation for unit vector.' },
        { key:'D', display:'i',      latex:'\\mathbf{i}',        name:'Unit vector i',  tip:'x-direction unit vector.' },
        { key:'E', display:'j',      latex:'\\mathbf{j}',        name:'Unit vector j',  tip:'y-direction unit vector.' },
        { key:'F', display:'k',      latex:'\\mathbf{k}',        name:'Unit vector k',  tip:'z-direction unit vector.' },
        { key:'G', display:'|a|',    latex:'\\lvert \\mathbf{a} \\rvert', name:'Magnitude', tip:'Length of vector a.' },
        { key:'H', display:'a·b',    latex:'\\mathbf{a} \\cdot \\mathbf{b}', name:'Dot product', tip:'Scalar product.' },
        { key:'I', display:'a×b',    latex:'\\mathbf{a} \\times \\mathbf{b}', name:'Cross product', tip:'Vector product.' },
        { key:'J', display:'M',      latex:'\\mathbf{M}',        name:'Matrix M',       tip:'Bold letter for matrix.' },
        { key:'K', display:'Mᵀ',     latex:'\\mathbf{M}^T',     name:'Transpose',      tip:'Transpose of matrix M.' },
        { key:'L', display:'M⁻¹',    latex:'\\mathbf{M}^{-1}',  name:'Inverse matrix', tip:'Inverse of M.' },
        { key:'M', display:'det M',  latex:'\\det \\mathbf{M}',  name:'Determinant',    tip:'Determinant of M.' },
        { key:'N', display:'|M|',    latex:'\\lvert \\mathbf{M} \\rvert', name:'Det bars', tip:'Determinant using bars.' },
        { key:'O', display:'2×2 M',  latex:'\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', name:'2×2 matrix', tip:'Fills with placeholders a,b,c,d.', placeholder: true },
        { key:'P', display:'3×3 M',  latex:'\\begin{pmatrix} a & b & c \\\\ d & e & f \\\\ g & h & i \\end{pmatrix}', name:'3×3 matrix', tip:'Nine placeholder entries.', placeholder: true },
        { key:'Q', display:'ⁿCᵣ',   latex:'\\binom{n}{r}',     name:'Binomial nCr',   tip:'Vertical typeset form.' },
      ]
    },
    prob: {
      title: 'Probability & Statistics',
      symbols: [
        { key:'A', display:'P(A)',    latex:'P(A)',               name:'Probability P(A)', tip:'Probability of event A.' },
        { key:'B', display:'P(A|B)',  latex:'P(A \\mid B)',       name:'Conditional prob', tip:'P of A given B.' },
        { key:'C', display:'A∪B',    latex:'A \\cup B',          name:'Union event',      tip:'A or B.' },
        { key:'D', display:'A∩B',    latex:'A \\cap B',          name:'Intersection event',tip:'A and B.' },
        { key:'E', display:"A′",     latex:"A'",                 name:'Complement event', tip:'Not A.' },
        { key:'F', display:'E(X)',    latex:'E(X)',               name:'Expectation',      tip:'Expected value of X.' },
        { key:'G', display:'E[g(X)]', latex:'E[g(X)]',          name:'E of g(X)',        tip:'Expectation of a function.' },
        { key:'H', display:'Var(X)',  latex:'\\text{Var}(X)',    name:'Variance',         tip:'Variance of X.' },
        { key:'I', display:'B(n,p)',  latex:'B(n, p)',           name:'Binomial dist',    tip:'X ~ B(n,p) notation.' },
        { key:'J', display:'Po(μ)',   latex:'\\text{Po}(\\mu)',  name:'Poisson dist',     tip:'X ~ Po(μ) notation.' },
        { key:'K', display:'N(μ,σ²)', latex:'N(\\mu, \\sigma^2)',name:'Normal dist',     tip:'X ~ N(μ,σ²) notation.' },
        { key:'L', display:'μ',       latex:'\\mu',              name:'Mu (population mean)', tip:'Population mean.' },
        { key:'M', display:'σ',       latex:'\\sigma',           name:'Sigma (std dev)',  tip:'Population standard deviation.' },
        { key:'N', display:'σ²',      latex:'\\sigma^2',         name:'Variance σ²',     tip:'Population variance.' },
        { key:'O', display:'x̄',      latex:'\\bar{x}',          name:'Sample mean',      tip:'Mean of a sample.' },
        { key:'P', display:'s²',      latex:'s^2',               name:'Sample variance',  tip:'Unbiased sample variance.' },
        { key:'Q', display:'φ',       latex:'\\phi',             name:'Phi (lowercase)',  tip:'Standard normal PDF.' },
        { key:'R', display:'Φ',       latex:'\\Phi',             name:'Phi (uppercase)',  tip:'Standard normal CDF.' },
        { key:'S', display:'ρ',       latex:'\\rho',             name:'Rho (correlation)',tip:'Pearson correlation coefficient.' },
        { key:'T', display:'r',       latex:'r',                 name:'Sample correlation',tip:'Sample Pearson r.' },
      ]
    }
  };

  SSSJ.MATH_GROUPS = MATH_GROUPS;

  // ── Palette DOM ───────────────────────────────────────────────
  const palette      = document.getElementById('math-palette');
  const paletteTitle = document.getElementById('math-palette-title');
  const paletteSyms  = document.getElementById('math-palette-symbols');
  const paletteClose = document.getElementById('math-palette-close');

  // Math tier-3 tooltip
  const mathTooltip  = document.createElement('div');
  mathTooltip.className = 'math-tooltip';
  mathTooltip.id = 'math-tooltip';
  document.body.appendChild(mathTooltip);

  let currentGroup = null;
  let paletteKeyHandler = null;

  paletteClose.addEventListener('click', closePalette);

  function closePalette() {
    palette.hidden = true;
    document.querySelectorAll('.math-group-btn').forEach(b => b.classList.remove('palette-open'));
    if (paletteKeyHandler) {
      document.removeEventListener('keydown', paletteKeyHandler);
      paletteKeyHandler = null;
    }
    currentGroup = null;
  }

  function openPalette(groupId) {
    const group = MATH_GROUPS[groupId];
    if (!group) return;

    // Toggle
    if (!palette.hidden && currentGroup === groupId) {
      closePalette();
      return;
    }

    closePalette();
    currentGroup = groupId;

    paletteTitle.textContent = group.title;
    paletteSyms.innerHTML = '';

    group.symbols.forEach(sym => {
      const btn = document.createElement('button');
      btn.className = 'math-sym-btn';
      btn.setAttribute('data-latex', sym.latex);
      btn.setAttribute('data-key', sym.key);
      btn.setAttribute('type', 'button');

      // Render symbol with KaTeX
      const rendered = document.createElement('span');
      try {
        katex.render(sym.latex, rendered, { throwOnError: false, displayMode: false, maxSize: 1.4 });
      } catch(e) {
        rendered.textContent = sym.display;
      }
      btn.appendChild(rendered);

      // Key badge
      const keySpan = document.createElement('span');
      keySpan.className = 'sym-key';
      keySpan.textContent = sym.key;
      btn.appendChild(keySpan);

      // Tier-3 tooltip
      btn.addEventListener('mouseenter', (e) => showMathTooltip(e, sym));
      btn.addEventListener('mouseleave',  () => hideMathTooltip());

      btn.addEventListener('click', () => {
        SSSJ.insertMath(sym.latex);
        // Keep palette open
      });

      paletteSyms.appendChild(btn);
    });

    palette.hidden = false;

    // Position below the group button
    const groupBtn = document.querySelector(`.math-group-btn[data-group="${groupId}"]`);
    if (groupBtn) {
      const rect = groupBtn.getBoundingClientRect();
      palette.style.left = Math.min(rect.left, window.innerWidth - 360) + 'px';
      palette.style.top  = (rect.bottom + 4) + 'px';
      palette.style.right = 'auto';
      groupBtn.classList.add('palette-open');
    }

    // Letter shortcut keys while palette is open
    paletteKeyHandler = (e) => {
      if (e.key === 'Escape') { closePalette(); return; }
      if (e.target.matches('input, textarea, select')) return;
      const key = e.key.toUpperCase();
      const sym = group.symbols.find(s => s.key === key);
      if (sym) {
        e.preventDefault();
        SSSJ.insertMath(sym.latex);
      }
    };
    document.addEventListener('keydown', paletteKeyHandler);
  }

  SSSJ.openMathPalette = openPalette;

  // ── Math group buttons ────────────────────────────────────────
  document.querySelectorAll('.math-group-btn').forEach(btn => {
    btn.addEventListener('click', () => openPalette(btn.dataset.group));
  });

  // Close on outside click
  document.addEventListener('mousedown', e => {
    if (!palette.hidden && !palette.contains(e.target) && !e.target.classList.contains('math-group-btn')) {
      closePalette();
    }
  });

  // ── Tier-3 tooltip ────────────────────────────────────────────
  function showMathTooltip(event, sym) {
    const preview = document.createElement('span');
    try {
      katex.render(sym.latex, preview, { throwOnError: false, displayMode: false });
    } catch(e) {
      preview.textContent = sym.display;
    }

    mathTooltip.innerHTML = '';
    const name = document.createElement('div');
    name.className = 'mt-name';
    name.textContent = sym.name;
    mathTooltip.appendChild(name);

    const render = document.createElement('div');
    render.className = 'mt-render';
    render.appendChild(preview);
    mathTooltip.appendChild(render);

    const keyLine = document.createElement('div');
    keyLine.className = 'mt-key';
    keyLine.textContent = `Shortcut: press ${sym.key} while palette is open`;
    mathTooltip.appendChild(keyLine);

    const tipLine = document.createElement('div');
    tipLine.className = 'mt-tip';
    tipLine.textContent = sym.tip;
    mathTooltip.appendChild(tipLine);

    mathTooltip.style.display = 'block';
    const rect = event.target.getBoundingClientRect();
    let left = rect.right + 8;
    if (left + 200 > window.innerWidth) left = rect.left - 208;
    mathTooltip.style.left = left + 'px';
    mathTooltip.style.top  = Math.min(rect.top, window.innerHeight - 120) + 'px';
  }

  function hideMathTooltip() {
    mathTooltip.style.display = 'none';
  }

  console.log('[SSSj] Math palette ready.');

})();
