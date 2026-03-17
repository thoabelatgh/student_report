(function () {
    const THEMES = [
        'dark-space', 'dark-ocean', 'dark-ember',
        'light-clean', 'light-nature', 'light-rose'
    ];

    function applyTheme(theme) {
        if (!THEMES.includes(theme)) theme = 'dark-space';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('sms-theme', theme);
        // Mark the active swatch (swatches may not be in DOM yet on first call from head)
        document.querySelectorAll('.theme-swatch').forEach(function (el) {
            el.classList.toggle('active', el.dataset.theme === theme);
        });
    }

    window.setTheme = function (theme) {
        applyTheme(theme);
        var panel = document.getElementById('themePanel');
        if (panel) panel.classList.remove('open');
    };

    window.toggleThemePicker = function () {
        var panel = document.getElementById('themePanel');
        if (panel) panel.classList.toggle('open');
    };

    // Close picker when clicking anywhere outside it
    document.addEventListener('click', function (e) {
        var wrapper = document.getElementById('themePickerWrapper');
        if (wrapper && !wrapper.contains(e.target)) {
            var panel = document.getElementById('themePanel');
            if (panel) panel.classList.remove('open');
        }
    });

    // Apply saved theme on load and mark active swatch
    applyTheme(localStorage.getItem('sms-theme') || 'dark-space');
})();
