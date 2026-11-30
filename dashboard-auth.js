"use strict";

// Open dashboard: no password is required. Anyone who can reach the dashboard URL can use it.
function createDashboardAuth() {
  return {
    dashboardAuthorized: () => true,
    isConfigured: () => false
  };
}

module.exports = { createDashboardAuth };
