'use strict';

// Pure performance calculations for user-entered campaign analytics.
// Ratios are null when their denominator is missing or zero; no performance
// benchmarks or fictional results are inferred.
const FIELDS = ['budget', 'spent', 'views', 'reach', 'clicks', 'followers'];

function totals(items) {
  if (!Array.isArray(items)) throw new TypeError('Campaigns must be an array.');
  const out = Object.fromEntries(FIELDS.map(key => [key, 0]));
  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new TypeError('Campaign records must be objects.');
    }
    for (const key of FIELDS) {
      const value = item[key] === undefined ? 0 : item[key];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new TypeError('Campaign metric ' + key + ' must be a finite non-negative number.');
      }
      out[key] += value;
    }
  }
  return out;
}

function divide(numerator, denominator, multiplier = 1) {
  return denominator > 0 ? numerator / denominator * multiplier : null;
}

function metricsFrom(t) {
  return {
    costPerThousandViews: divide(t.spent, t.views, 1000),
    costPerClick: divide(t.spent, t.clicks),
    costPerFollower: divide(t.spent, t.followers),
    clicksPerThousandReach: divide(t.clicks, t.reach, 1000),
    budgetUsedPercent: divide(t.spent, t.budget, 100)
  };
}

function campaignMetrics(item) {
  return metricsFrom(totals([item]));
}

function byPlatform(items) {
  if (!Array.isArray(items)) throw new TypeError('Campaigns must be an array.');
  const groups = new Map();
  for (const item of items) {
    if (!item || typeof item.platform !== 'string' || !item.platform.trim()) {
      throw new TypeError('Campaign platform must be a non-empty string.');
    }
    if (!groups.has(item.platform)) groups.set(item.platform, []);
    groups.get(item.platform).push(item);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([platform, campaigns]) => ({
    platform,
    ...summarize(campaigns)
  }));
}

function summarize(items) {
  const total = totals(items);
  const notes = [];
  if (!items.length) {
    notes.push('Save a campaign to start comparing real results.');
  } else {
    if (total.views === 0) notes.push('No views have been entered yet; add figures from the platform’s own analytics.');
    if (total.reach > 0 && total.clicks === 0) notes.push('No clicks are recorded against reach; consider testing a clearer call to action.');
    if (total.reach > 0 && total.followers === 0) notes.push('No follower gains are recorded; test a clearer reason for viewers to follow.');
    if (total.budget > 0 && total.spent > total.budget) notes.push('Recorded spend is above the combined planned budget; review campaign budgets.');
    if (total.spent === 0) notes.push('No spend is recorded; paid efficiency metrics are unavailable for these campaigns.');
    if (!notes.length) notes.push('Use the platform’s native analytics to update results regularly and compare campaigns over time.');
  }
  return { campaignCount: items.length, totals: total, metrics: metricsFrom(total), notes };
}

module.exports = { campaignMetrics, summarize, byPlatform };

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]