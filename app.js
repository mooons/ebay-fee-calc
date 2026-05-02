(function (root) {
  "use strict";

  const DATA = root.EBAY_FEE_RULES;
  const STORAGE_KEY = "ebay-fee-calc:v2";

  const defaults = {
    mode: "forward",
    profile: "no-store",
    category: "most_categories",
    itemPrice: 49.99,
    targetProfit: 20,
    buyerShipping: 0,
    itemCost: 18,
    sellerShipping: 6.75,
    otherCosts: 1.25,
    taxRate: 8.25,
    taxShipping: true,
    listingFees: 0,
    adRate: 0,
    international: false,
    topRatedPlus: false,
    performanceRate: 0,
    advancedOpen: false
  };

  const SHARE_FIELDS = [
    ["mode", "text"],
    ["profile", "text"],
    ["category", "text"],
    ["itemPrice", "number"],
    ["targetProfit", "number"],
    ["buyerShipping", "number"],
    ["itemCost", "number"],
    ["sellerShipping", "number"],
    ["otherCosts", "number"],
    ["taxRate", "number"],
    ["taxShipping", "boolean"],
    ["listingFees", "number"],
    ["adRate", "number"],
    ["international", "boolean"],
    ["topRatedPlus", "boolean"],
    ["performanceRate", "number"],
    ["advancedOpen", "boolean"]
  ];

  const moneyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: DATA.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const percentFormatter = new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  function cleanNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    const text = String(value || "").replace(/[$,%\s,]/g, "");
    const number = Number(text);
    return Number.isFinite(number) ? number : 0;
  }

  function clampZero(value) {
    return Math.max(0, cleanNumber(value));
  }

  function roundCents(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  function compactNumber(value) {
    return roundCents(cleanNumber(value)).toFixed(2).replace(/\.?0+$/, "");
  }

  function money(value) {
    return moneyFormatter.format(roundCents(value));
  }

  function pct(value) {
    return percentFormatter.format(value);
  }

  function getCategory(categoryId) {
    return DATA.categories.find((category) => category.id === categoryId) || DATA.categories[0];
  }

  function getRule(profileId, categoryId) {
    const rules = DATA.ruleSets[profileId] || DATA.ruleSets[defaults.profile];
    return rules[categoryId] || rules.default;
  }

  function findConditionalBranch(rule, amount) {
    if (rule.kind !== "conditional") return rule;
    const branch = rule.branches.find((candidate) => {
      const minOk = candidate.min === undefined || amount >= candidate.min;
      const ltOk = candidate.lt === undefined || amount < candidate.lt;
      return minOk && ltOk;
    });
    return branch ? branch.rule : rule.branches[rule.branches.length - 1].rule;
  }

  function calculatePercentageFee(rule, amount) {
    const activeRule = findConditionalBranch(rule, amount);

    if (activeRule.kind === "flat") {
      const bracket = activeRule.brackets.find((candidate) => {
        return candidate.upTo === null || amount <= candidate.upTo;
      }) || activeRule.brackets[activeRule.brackets.length - 1];
      const fee = amount * bracket.rate;
      return {
        fee,
        activeRule,
        rows: [
          {
            label: "Final value fee percentage",
            amount: fee,
            note: `${pct(bracket.rate)} of ${money(amount)}`
          }
        ]
      };
    }

    let fee = 0;
    let previousLimit = 0;
    const rows = [];

    activeRule.tiers.forEach((tier) => {
      const upper = tier.upTo === null ? amount : Math.min(amount, tier.upTo);
      const taxable = Math.max(0, upper - previousLimit);
      if (taxable > 0) {
        const tierFee = taxable * tier.rate;
        fee += tierFee;
        rows.push({
          label: "Final value fee percentage",
          amount: tierFee,
          note: `${pct(tier.rate)} of ${money(taxable)}`
        });
      }
      if (tier.upTo !== null) previousLimit = tier.upTo;
    });

    return { fee, activeRule, rows };
  }

  function describeRule(rule, amount) {
    const activeRule = findConditionalBranch(rule, amount);
    if (activeRule.kind === "flat") {
      const bracket = activeRule.brackets.find((candidate) => {
        return candidate.upTo === null || amount <= candidate.upTo;
      }) || activeRule.brackets[activeRule.brackets.length - 1];
      const limit = activeRule.brackets.length === 1
        ? "all sale amounts"
        : bracket.upTo === null
          ? "all amounts above the prior threshold"
          : `${money(bracket.upTo)} or less`;
      const waived = activeRule.waivePerOrder ? ", per-order fee waived" : "";
      return `${pct(bracket.rate)} for ${limit}${waived}`;
    }

    const pieces = activeRule.tiers.map((tier, index) => {
      if (tier.upTo === null) return `${pct(tier.rate)} over the prior tier`;
      if (index === 0) return `${pct(tier.rate)} up to ${money(tier.upTo)}`;
      return `${pct(tier.rate)} up to ${money(tier.upTo)}`;
    });
    return pieces.join(", ");
  }

  function perOrderFee(activeRule, feeBasis) {
    if (feeBasis <= 0) return 0;
    if (activeRule.waivePerOrder) return 0;
    return feeBasis <= DATA.perOrderFee.threshold
      ? DATA.perOrderFee.atOrBelow
      : DATA.perOrderFee.above;
  }

  function normalizeState(state) {
    const merged = Object.assign({}, defaults, state || {});
    return Object.assign({}, merged, {
      mode: merged.mode === "reverse" ? "reverse" : defaults.mode,
      profile: DATA.profiles.some((profile) => profile.id === merged.profile) ? merged.profile : defaults.profile,
      category: DATA.categories.some((category) => category.id === merged.category) ? merged.category : defaults.category,
      itemPrice: clampZero(merged.itemPrice),
      targetProfit: cleanNumber(merged.targetProfit),
      buyerShipping: clampZero(merged.buyerShipping),
      itemCost: clampZero(merged.itemCost),
      sellerShipping: clampZero(merged.sellerShipping),
      otherCosts: clampZero(merged.otherCosts),
      taxRate: clampZero(merged.taxRate),
      listingFees: clampZero(merged.listingFees),
      adRate: clampZero(merged.adRate),
      performanceRate: clampZero(merged.performanceRate),
      international: Boolean(merged.international),
      topRatedPlus: Boolean(merged.topRatedPlus),
      taxShipping: Boolean(merged.taxShipping),
      advancedOpen: Boolean(merged.advancedOpen)
    });
  }

  function encodeStateParams(stateInput) {
    const state = normalizeState(stateInput || defaults);
    const params = new URLSearchParams();
    SHARE_FIELDS.forEach(([key, type]) => {
      if (type === "boolean") {
        params.set(key, state[key] ? "1" : "0");
      } else if (type === "number") {
        params.set(key, compactNumber(state[key]));
      } else {
        params.set(key, state[key]);
      }
    });
    return params;
  }

  function decodeStateParams(search) {
    const params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(String(search || "").replace(/^\?/, ""));
    const hasStateParam = SHARE_FIELDS.some(([key]) => params.has(key));
    if (!hasStateParam) return null;

    const state = {};
    SHARE_FIELDS.forEach(([key, type]) => {
      if (!params.has(key)) return;
      const value = params.get(key);
      if (type === "boolean") {
        state[key] = value === "1" || value === "true";
      } else if (type === "number") {
        state[key] = cleanNumber(value);
      } else {
        state[key] = value;
      }
    });
    return normalizeState(state);
  }

  function calculate(stateInput) {
    const state = normalizeState(stateInput || defaults);
    const category = getCategory(state.category);
    const unsupported = Boolean(category.unsupported);
    const rule = getRule(state.profile, state.category);

    const itemPrice = state.itemPrice;
    const revenue = itemPrice + state.buyerShipping;
    const taxableAmount = itemPrice + (state.taxShipping ? state.buyerShipping : 0);
    const salesTax = taxableAmount * (state.taxRate / 100);
    const feeBasis = revenue + salesTax;

    if (unsupported) {
      return {
        state,
        category,
        unsupported: true,
        message: DATA.unsupportedMessage,
        revenue,
        salesTax,
        feeBasis,
        profit: 0,
        totalFees: 0,
        totalCosts: state.itemCost + state.sellerShipping + state.otherCosts
      };
    }

    const percentage = calculatePercentageFee(rule, feeBasis);
    const topRatedDiscount = state.topRatedPlus
      ? percentage.fee * DATA.topRatedPlusDiscount
      : 0;
    const orderFee = perOrderFee(percentage.activeRule, feeBasis);
    const finalValueFee = percentage.fee - topRatedDiscount + orderFee;
    const adFee = feeBasis * (state.adRate / 100);
    const internationalFee = state.international ? feeBasis * DATA.internationalRate : 0;
    const performanceFee = feeBasis * (state.performanceRate / 100);
    const totalFees =
      finalValueFee +
      adFee +
      internationalFee +
      performanceFee +
      state.listingFees;
    const totalCosts = state.itemCost + state.sellerShipping + state.otherCosts;
    const profit = revenue - totalFees - totalCosts;
    const margin = revenue > 0 ? profit / revenue : 0;

    const feeRows = percentage.rows.slice();
    if (topRatedDiscount > 0) {
      feeRows.push({
        label: "Top Rated Plus discount",
        amount: -topRatedDiscount,
        note: `10% off percentage final value fee only`
      });
    }
    feeRows.push({
      label: "Per-order fee",
      amount: orderFee,
      note: orderFee === 0 ? "Waived by category rule" : feeBasis <= 10 ? "$0.30 at $10.00 or less" : "$0.40 over $10.00"
    });
    if (state.adRate > 0) {
      feeRows.push({
        label: "Promoted Listings Standard",
        amount: adFee,
        note: `${state.adRate}% of total sale amount`
      });
    }
    if (state.international) {
      feeRows.push({
        label: "International fee",
        amount: internationalFee,
        note: "1.65% of total sale amount"
      });
    }
    if (state.performanceRate > 0) {
      feeRows.push({
        label: "Performance surcharge",
        amount: performanceFee,
        note: `${state.performanceRate}% of total sale amount`
      });
    }
    if (state.listingFees > 0) {
      feeRows.push({
        label: "Listing and upgrade fees",
        amount: state.listingFees,
        note: "Manual input"
      });
    }

    return {
      state,
      category,
      unsupported: false,
      rule,
      activeRule: percentage.activeRule,
      ruleDescription: describeRule(rule, feeBasis),
      itemPrice,
      revenue,
      taxableAmount,
      salesTax,
      feeBasis,
      percentageFinalValueFee: percentage.fee,
      topRatedDiscount,
      perOrderFee: orderFee,
      finalValueFee,
      adFee,
      internationalFee,
      performanceFee,
      listingFees: state.listingFees,
      totalFees,
      totalCosts,
      profit,
      margin,
      feeRows
    };
  }

  function solveForPrice(stateInput) {
    const baseState = normalizeState(stateInput || defaults);
    const target = cleanNumber(baseState.targetProfit);
    const category = getCategory(baseState.category);
    if (category.unsupported) {
      return {
        solved: false,
        reason: DATA.unsupportedMessage,
        result: calculate(Object.assign({}, baseState, { itemPrice: 0 }))
      };
    }

    let low = 0;
    let high = Math.max(1000, Math.ceil((target + baseState.itemCost + baseState.sellerShipping + baseState.otherCosts) * 200));
    const maxCents = 100000000;

    const profitAt = (cents) => {
      return calculate(Object.assign({}, baseState, { itemPrice: cents / 100 })).profit;
    };

    while (profitAt(high) < target && high < maxCents) {
      high *= 2;
    }

    if (high >= maxCents && profitAt(high) < target) {
      return {
        solved: false,
        reason: "No price under $1,000,000.00 reaches the requested target profit with these inputs.",
        result: calculate(Object.assign({}, baseState, { itemPrice: high / 100 }))
      };
    }

    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (profitAt(mid) >= target) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }

    const solvedState = Object.assign({}, baseState, { itemPrice: low / 100 });
    return {
      solved: true,
      target,
      priceCents: low,
      result: calculate(solvedState)
    };
  }

  root.EBAY_FEE_CALC = {
    defaults,
    cleanNumber,
    roundCents,
    money,
    pct,
    getCategory,
    getRule,
    encodeStateParams,
    decodeStateParams,
    calculate,
    solveForPrice
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.EBAY_FEE_CALC;
  }

  if (typeof document === "undefined") return;

  const $ = (id) => document.getElementById(id);
  const form = $("calculatorForm");
  const categorySelect = $("category");
  const categorySearch = $("categorySearch");
  const sourceLinks = $("sourceLinks");
  const lastReviewed = $("lastReviewed");
  const priceField = $("priceField");
  const targetField = $("targetField");
  const primaryLabel = $("primaryLabel");
  const primaryValue = $("primaryValue");
  const primarySubtext = $("primarySubtext");
  const profitValue = $("profitValue");
  const marginValue = $("marginValue");
  const totalFeesValue = $("totalFeesValue");
  const buyerTotalValue = $("buyerTotalValue");
  const taxValue = $("taxValue");
  const ruleMeta = $("ruleMeta");
  const warningBox = $("warningBox");
  const warningText = $("warningText");
  const breakdownBody = $("breakdownBody");
  const copyButton = $("copyButton");
  const resetButton = $("resetButton");
  const copyLinkButton = $("copyLinkButton");
  const advancedDetails = $("advancedDetails");

  function fieldValue(id) {
    const field = $(id);
    if (!field) return undefined;
    if (field.type === "checkbox") return field.checked;
    return field.value;
  }

  function currentMode() {
    const checked = document.querySelector("input[name='mode']:checked");
    return checked ? checked.value : defaults.mode;
  }

  function collectState() {
    return normalizeState({
      mode: currentMode(),
      profile: fieldValue("profile"),
      category: fieldValue("category"),
      itemPrice: fieldValue("itemPrice"),
      targetProfit: fieldValue("targetProfit"),
      buyerShipping: fieldValue("buyerShipping"),
      itemCost: fieldValue("itemCost"),
      sellerShipping: fieldValue("sellerShipping"),
      otherCosts: fieldValue("otherCosts"),
      taxRate: fieldValue("taxRate"),
      taxShipping: fieldValue("taxShipping"),
      listingFees: fieldValue("listingFees"),
      adRate: fieldValue("adRate"),
      international: fieldValue("international"),
      topRatedPlus: fieldValue("topRatedPlus"),
      performanceRate: fieldValue("performanceRate"),
      advancedOpen: advancedDetails ? advancedDetails.open : defaults.advancedOpen
    });
  }

  function setNumericField(id, value) {
    const field = $(id);
    if (field) field.value = Number(value).toFixed(2).replace(/\.00$/, "");
  }

  function applyState(state) {
    const merged = normalizeState(state || defaults);
    document.querySelectorAll("input[name='mode']").forEach((radio) => {
      radio.checked = radio.value === merged.mode;
    });
    $("profile").value = merged.profile;
    renderCategoryOptions(categorySearch.value || "", merged.category);
    setNumericField("itemPrice", merged.itemPrice);
    setNumericField("targetProfit", merged.targetProfit);
    setNumericField("buyerShipping", merged.buyerShipping);
    setNumericField("itemCost", merged.itemCost);
    setNumericField("sellerShipping", merged.sellerShipping);
    setNumericField("otherCosts", merged.otherCosts);
    setNumericField("taxRate", merged.taxRate);
    setNumericField("listingFees", merged.listingFees);
    setNumericField("adRate", merged.adRate);
    $("taxShipping").checked = merged.taxShipping;
    $("international").checked = merged.international;
    $("topRatedPlus").checked = merged.topRatedPlus;
    $("performanceRate").value = String(merged.performanceRate);
    syncAdvancedDisclosure(merged);
  }

  function loadState() {
    const urlState = decodeStateParams(window.location.search);
    if (urlState) return urlState;

    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return stored ? normalizeState(stored) : defaults;
    } catch (_error) {
      return defaults;
    }
  }

  function buildShareUrl(state) {
    const url = new URL(window.location.href);
    url.search = encodeStateParams(state).toString();
    url.hash = "";
    return url.href;
  }

  async function writeClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_error) {
        /* Fall through to the textarea copy path for file:// and older browsers. */
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_error) {
      copied = false;
    }
    textarea.remove();
    return copied;
  }

  function flashButton(button, text, resetText) {
    button.textContent = text;
    setTimeout(() => {
      button.textContent = resetText;
    }, 1400);
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_error) {
      /* localStorage can be disabled in strict browser modes. */
    }
  }

  function renderProfiles() {
    const profile = $("profile");
    DATA.profiles.forEach((entry) => {
      const option = document.createElement("option");
      option.value = entry.id;
      option.textContent = entry.label;
      profile.appendChild(option);
    });
  }

  function renderCategoryOptions(filterText, selectedId) {
    const filter = String(filterText || "").trim().toLowerCase();
    const selected = selectedId || categorySelect.value || defaults.category;
    categorySelect.innerHTML = "";

    const byGroup = new Map();
    DATA.categories.forEach((category) => {
      const haystack = `${category.label} ${category.group} ${category.tags || ""}`.toLowerCase();
      if (filter && !haystack.includes(filter)) return;
      if (!byGroup.has(category.group)) byGroup.set(category.group, []);
      byGroup.get(category.group).push(category);
    });

    byGroup.forEach((items, group) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = group;
      items.forEach((category) => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.label;
        optgroup.appendChild(option);
      });
      categorySelect.appendChild(optgroup);
    });

    const hasSelected = Array.from(categorySelect.options).some((option) => option.value === selected);
    if (hasSelected) {
      categorySelect.value = selected;
    } else if (categorySelect.options.length) {
      categorySelect.selectedIndex = 0;
    }
  }

  function renderSources() {
    sourceLinks.innerHTML = "";
    DATA.sources.forEach((source, index) => {
      if (index > 0) sourceLinks.append(" | ");
      const link = document.createElement("a");
      link.href = source.url;
      link.textContent = source.label;
      link.rel = "noopener";
      sourceLinks.appendChild(link);
    });
    lastReviewed.textContent = DATA.reviewedOn;
  }

  function renderMode(state) {
    const reverse = state.mode === "reverse";
    priceField.hidden = reverse;
    targetField.hidden = !reverse;
    copyButton.hidden = !reverse;
  }

  function hasAdvancedValues(state) {
    return state.listingFees > 0 ||
      state.adRate > 0 ||
      state.performanceRate > 0 ||
      state.international ||
      state.topRatedPlus;
  }

  function syncAdvancedDisclosure(state) {
    if (!advancedDetails) return;
    advancedDetails.open = state.advancedOpen || hasAdvancedValues(state);
  }

  function renderWarnings(messages) {
    const visibleMessages = messages.filter(Boolean);
    warningBox.hidden = visibleMessages.length === 0;
    warningText.innerHTML = "";
    visibleMessages.forEach((message) => {
      const item = document.createElement("li");
      item.textContent = message;
      warningText.appendChild(item);
    });
  }

  function renderBreakdown(result) {
    breakdownBody.innerHTML = "";
    const rows = [
      { label: "Buyer item price", amount: result.itemPrice, note: "Seller revenue before eBay fees" },
      { label: "Buyer shipping / handling", amount: result.state.buyerShipping, note: "Seller revenue before eBay fees" },
      { label: "Estimated sales tax", amount: result.salesTax, note: "Collected from buyer, not seller revenue" },
      ...(result.feeRows || []),
      { label: "Item cost", amount: result.state.itemCost, note: "Manual cost input" },
      { label: "Seller shipping cost", amount: result.state.sellerShipping, note: "Manual cost input" },
      { label: "Other costs", amount: result.state.otherCosts, note: "Manual cost input" }
    ];

    rows.forEach((row) => {
      if (Math.abs(row.amount) < 0.005 && !row.note.includes("Seller revenue")) return;
      const tr = document.createElement("tr");
      const label = document.createElement("td");
      const note = document.createElement("span");
      const amount = document.createElement("td");
      label.textContent = row.label;
      note.className = "line-note";
      note.textContent = row.note;
      label.appendChild(note);
      amount.textContent = money(row.amount);
      amount.className = row.amount < 0 ? "positive-money" : "";
      tr.append(label, amount);
      breakdownBody.appendChild(tr);
    });
  }

  function renderResult(state) {
    const reverse = state.mode === "reverse";
    const solved = reverse ? solveForPrice(state) : null;
    const result = reverse ? solved.result : calculate(state);
    const warnings = [];

    if (result.unsupported) {
      warnings.push(result.message);
      primaryLabel.textContent = "Unsupported category";
      primaryValue.textContent = "No estimate";
      primarySubtext.textContent = result.category.label;
      profitValue.textContent = "No estimate";
      marginValue.textContent = "No estimate";
      totalFeesValue.textContent = "No estimate";
      buyerTotalValue.textContent = money(result.revenue);
      taxValue.textContent = money(result.salesTax);
      ruleMeta.textContent = DATA.unsupportedMessage;
      breakdownBody.innerHTML = "";
      renderWarnings(warnings);
      return;
    }

    if (reverse && !solved.solved) warnings.push(solved.reason);
    if (state.topRatedPlus) warnings.push("Top Rated Plus assumes this listing qualifies for the discount.");
    if (state.adRate > 0) warnings.push("Promoted Listings fees apply only when eBay attributes the sale to the ad.");
    if (state.performanceRate > 0) warnings.push("Performance surcharges are additional final value fees and are not reduced by Top Rated Plus.");

    primaryLabel.textContent = reverse ? "Suggested item price" : "Item price";
    primaryValue.textContent = money(result.itemPrice);
    primarySubtext.textContent = reverse
      ? `${money(result.revenue)} buyer pre-tax total`
      : `${money(result.revenue)} buyer pre-tax total`;
    profitValue.textContent = money(result.profit);
    marginValue.textContent = Number.isFinite(result.margin) ? pct(result.margin) : "0%";
    totalFeesValue.textContent = money(result.totalFees);
    buyerTotalValue.textContent = money(result.feeBasis);
    taxValue.textContent = money(result.salesTax);
    ruleMeta.textContent = `${result.category.label}: ${result.ruleDescription}`;
    renderBreakdown(result);
    renderWarnings(warnings);
  }

  function update() {
    const state = collectState();
    renderMode(state);
    renderResult(state);
    saveState(state);
  }

  function reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_error) {
      /* Ignore disabled storage. */
    }
    categorySearch.value = "";
    applyState(defaults);
    update();
  }

  async function copySuggestedPrice() {
    const state = collectState();
    const solved = solveForPrice(state);
    if (!solved.solved) return;
    const copied = await writeClipboard(roundCents(solved.result.itemPrice).toFixed(2));
    flashButton(copyButton, copied ? "Copied" : "Copy failed", "Copy price");
  }

  async function copyShareLink() {
    const copied = await writeClipboard(buildShareUrl(collectState()));
    flashButton(copyLinkButton, copied ? "Copied link" : "Copy failed", "Copy link");
  }

  renderProfiles();
  renderCategoryOptions("", defaults.category);
  renderSources();
  applyState(loadState());
  update();

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  categorySearch.addEventListener("input", () => {
    renderCategoryOptions(categorySearch.value, categorySelect.value);
    update();
  });
  resetButton.addEventListener("click", reset);
  copyButton.addEventListener("click", copySuggestedPrice);
  copyLinkButton.addEventListener("click", copyShareLink);
})(typeof window !== "undefined" ? window : globalThis);
