/* ==========================================================================
   Welcome Landing Page — Template Introduction & Application Entry
   ========================================================================== */

(function (global) {
  'use strict';

  function renderLanding(container) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var st = Store.getState();
    var tenantCount = st.tenants ? st.tenants.length : 4;
    var navCount = Store.NAV_ITEMS ? Store.NAV_ITEMS.length : 11;

    var isDark = global.FlutterTheme && global.FlutterTheme.getActiveTheme() === 'dark';

    container.innerHTML =
      '<div class="landing-page">' +
        '<header class="landing-header" role="banner">' +
          '<div class="landing-header__inner">' +
            '<a href="#/welcome" class="landing-wordmark">' +
              '<span class="flutter-mark">' + UI.flutterMark(16) + '</span>' +
              '<span>SaaS Admin</span>' +
            '</a>' +
            '<nav class="landing-header__nav" aria-label="Landing sections">' +
              '<a href="#landing-inside" class="landing-nav-link">Modules</a>' +
              '<a href="#landing-highlights" class="landing-nav-link">Highlights</a>' +
              '<a href="#/flutter" class="landing-nav-link">Flutter Project</a>' +
            '</nav>' +
            '<button type="button" class="landing-header__cta" data-enter-app>Enter Workspace</button>' +
          '</div>' +
        '</header>' +

        '<main class="landing-main">' +
          /* Hero Section */
          '<section class="landing-hero" aria-labelledby="landing-hero-title">' +
            '<div class="landing-hero__copy">' +
              '<h1 id="landing-hero-title" class="landing-headline">Welcome to SaaS Admin and Workspace.</h1>' +
              '<p class="landing-lead">' +
                'Designed in Flutter Material 3 with tonal surfaces, collapsible navigation rail, light and dark color schemes, multi-tenant switching, RBAC permissions, feature rollouts, billing, and audit logs.' +
              '</p>' +
              '<div class="landing-hero__actions">' +
                UI.splitCta({
                  label: 'Enter the Application',
                  variant: 'chartreuse',
                  className: 'landing-hero-cta',
                  attrs: 'data-enter-app'
                }) +
                '<button type="button" class="pill-btn" data-toggle-theme style="height:46px;padding:0 18px;">' +
                  UI.icon(isDark ? 'sun' : 'moon', 15) +
                  '<span>' + (isDark ? 'Light Theme' : 'Dark Theme') + '</span>' +
                '</button>' +
              '</div>' +
              '<div class="landing-meta-line" aria-label="Template overview">' +
                '<span>' + navCount + ' interactive views</span>' +
                '<span aria-hidden="true">·</span>' +
                '<span>' + tenantCount + ' sample workspaces</span>' +
                '<span aria-hidden="true">·</span>' +
                '<span>Material 3 ThemeData export</span>' +
              '</div>' +
            '</div>' +

            /* Architectural Shell Schematic Preview */
            '<div class="landing-preview" aria-hidden="true">' +
              '<div class="landing-preview__frame">' +
                '<aside class="landing-preview__rail">' +
                  '<div class="landing-preview__rail-group">Workspace</div>' +
                  '<div class="landing-preview__rail-item is-active">Overview</div>' +
                  '<div class="landing-preview__rail-item">Analytics</div>' +
                  '<div class="landing-preview__rail-item">Tenants</div>' +
                  '<div class="landing-preview__rail-item">Billing</div>' +
                  '<div class="landing-preview__rail-group">Delivery</div>' +
                  '<div class="landing-preview__rail-item">Feature Flags</div>' +
                  '<div class="landing-preview__rail-item">Developers</div>' +
                  '<div class="landing-preview__rail-group">Governance</div>' +
                  '<div class="landing-preview__rail-item">Team &amp; RBAC</div>' +
                  '<div class="landing-preview__rail-item">Audit Logs</div>' +
                '</aside>' +
                '<div class="landing-preview__canvas">' +
                  '<div class="landing-preview__hero-slab">' +
                    '<div class="landing-preview__eyebrow">Workspace Overview</div>' +
                    '<div class="landing-preview__title">Operations &amp; Quota Health</div>' +
                  '</div>' +
                  '<div class="landing-preview__kpis">' +
                    '<div class="landing-preview__kpi">' +
                      '<span class="landing-preview__kpi-label">Active Orgs</span>' +
                      '<span class="landing-preview__kpi-val tabular">' + tenantCount + '</span>' +
                    '</div>' +
                    '<div class="landing-preview__kpi">' +
                      '<span class="landing-preview__kpi-label">Views</span>' +
                      '<span class="landing-preview__kpi-val tabular">' + navCount + '</span>' +
                    '</div>' +
                    '<div class="landing-preview__kpi">' +
                      '<span class="landing-preview__kpi-label">p95 Latency</span>' +
                      '<span class="landing-preview__kpi-val tabular">48 ms</span>' +
                    '</div>' +
                  '</div>' +
                  '<div class="landing-preview__paper-grid">' +
                    '<div class="landing-preview__paper-card">' +
                      '<div class="landing-preview__paper-head">Request &amp; Webhook Volume</div>' +
                      '<div class="landing-preview__bars">' +
                        '<span style="height:44%"></span>' +
                        '<span style="height:68%"></span>' +
                        '<span style="height:56%"></span>' +
                        '<span style="height:82%"></span>' +
                        '<span style="height:74%"></span>' +
                        '<span style="height:94%"></span>' +
                        '<span style="height:78%"></span>' +
                      '</div>' +
                    '</div>' +
                    '<div class="landing-preview__paper-card">' +
                      '<div class="landing-preview__paper-head">Governance Controls</div>' +
                      '<div class="landing-preview__rows">' +
                        '<div><span>RBAC Matrix</span><span class="mono">Active</span></div>' +
                        '<div><span>Audit Trail</span><span class="mono">JSON Diff</span></div>' +
                        '<div><span>Flag Rollout</span><span class="mono">Staged</span></div>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</section>' +

          /* What You Can Expect Inside */
          '<section id="landing-inside" class="landing-section" aria-labelledby="landing-inside-title">' +
            '<div class="landing-section__head">' +
              '<h2 id="landing-inside-title" class="landing-section__title">What you can expect inside</h2>' +
              '<p class="landing-section__lead">' +
                'Once you enter, use the left navigation panel to move across eleven working modules covering multi-tenant operations, security governance, and developer tooling.' +
              '</p>' +
            '</div>' +

            '<div class="landing-bento">' +
              '<div class="landing-bento__row landing-bento__row--a">' +
                '<article class="landing-card landing-card--paper">' +
                  '<h3 class="landing-card__title">Workspaces, Quotas &amp; Billing</h3>' +
                  '<p class="landing-card__body">' +
                    'Manage tenant organizations, inspect seat and API consumption limits, estimate plan changes, review invoices, and provision new workspaces through a 4-step onboarding wizard.' +
                  '</p>' +
                  '<p class="landing-card__routes">Overview · Tenants · Billing &amp; Plans</p>' +
                '</article>' +

                '<article class="landing-card landing-card--paper">' +
                  '<h3 class="landing-card__title">Access Control &amp; Feature Rollouts</h3>' +
                  '<p class="landing-card__body">' +
                    'Edit role permissions in a live RBAC matrix, invite team members, and toggle environment-scoped feature flags with gradual rollout sliders.' +
                  '</p>' +
                  '<p class="landing-card__routes">Team &amp; RBAC · Feature Flags</p>' +
                '</article>' +
              '</div>' +

              '<div class="landing-bento__row landing-bento__row--b">' +
                '<article class="landing-card landing-card--paper">' +
                  '<h3 class="landing-card__title">Analytics, Alerts &amp; Audit Logs</h3>' +
                  '<p class="landing-card__body">' +
                    'Review latency, throughput, and volume charts, manage threshold alert rules, inspect before-and-after JSON diffs, and query audit events with the floating assistant overlay.' +
                  '</p>' +
                  '<p class="landing-card__routes">Analytics · Alert Rules · Audit Logs</p>' +
                '</article>' +

                '<article class="landing-card landing-card--paper">' +
                  '<h3 class="landing-card__title">Developer &amp; Workspace Controls</h3>' +
                  '<p class="landing-card__body">' +
                    'Generate scoped API keys, test and replay webhook deliveries, configure connected integrations, and adjust security policies including SSO and 2FA enforcement.' +
                  '</p>' +
                  '<p class="landing-card__routes">Developers · Integrations · Settings</p>' +
                '</article>' +
              '</div>' +
            '</div>' +
          '</section>' +

          /* Template Highlights */
          '<section id="landing-highlights" class="landing-section" aria-labelledby="landing-highlights-title">' +
            '<h2 id="landing-highlights-title" class="sr-only">Template highlights</h2>' +
            '<div class="landing-notes">' +
              '<div class="landing-note">' +
                '<h3 class="landing-note__title">Interactive local state</h3>' +
                '<p class="landing-note__body">' +
                  'Every edit, new organization, flag change, and audit entry saves automatically in your browser. Reset back to the clean starter dataset anytime from the sidebar.' +
                '</p>' +
              '</div>' +
              '<div class="landing-note">' +
                '<h3 class="landing-note__title">Left navigation &amp; mobile drawer</h3>' +
                '<p class="landing-note__body">' +
                  'On desktop, collapse or expand the left navigation panel as you work. On smaller screens, a sticky header and slide-out drawer keep every view within reach.' +
                '</p>' +
              '</div>' +
              '<div class="landing-note">' +
                '<h3 class="landing-note__title">Quick command &amp; shortcuts</h3>' +
                '<p class="landing-note__body">' +
                  'Inside the application, press Cmd+K to jump to any screen or tenant, tap [ to fold the sidebar, or open the shortcuts guide from the top of the rail.' +
                '</p>' +
              '</div>' +
            '</div>' +
          '</section>' +

          /* Closing CTA Slab */
          '<section class="landing-cta-slab" aria-labelledby="landing-cta-title">' +
            '<div class="landing-cta-slab__copy">' +
              '<h2 id="landing-cta-title" class="landing-cta-slab__title">Ready to step inside?</h2>' +
              '<p class="landing-cta-slab__body">' +
                'Launch the full workspace shell with the left navigation panel and live admin modules.' +
              '</p>' +
            '</div>' +
            '<div class="landing-cta-slab__action">' +
              UI.splitCta({
                label: 'Enter the Application',
                variant: 'oxblood',
                attrs: 'data-enter-app'
              }) +
            '</div>' +
          '</section>' +
        '</main>' +

        '<footer class="landing-footer">' +
          '<div class="landing-footer__inner">' +
            '<span>SaaS Admin and Workspace</span>' +
            '<span>Sample data is stored locally in your browser and can be reset at any time.</span>' +
          '</div>' +
        '</footer>' +
      '</div>';

    container.querySelectorAll('[data-enter-app]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (global.LoamApp && typeof global.LoamApp.navigate === 'function') {
          global.LoamApp.navigate('overview');
        } else {
          global.location.hash = '#/overview';
        }
      });
    });
  }

  global.LoamLanding = {
    render: renderLanding
  };
})(window);
