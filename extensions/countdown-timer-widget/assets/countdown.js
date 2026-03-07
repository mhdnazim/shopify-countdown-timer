document.addEventListener('DOMContentLoaded', async () => {
    const container = document.querySelector('.countdown-timer-container');
    if (!container) return;

    const shopDomain = container.dataset.shopDomain;
    if (!shopDomain) return;

    try {
        const response = await fetch(`/apps/countdown/timer?shop=${shopDomain}`);
        if (!response.ok) return;

        const data = await response.json();
        if (!data.timer) {
            container.style.display = 'none';
            return; // No active timer
        }

        initTimer(container, data.timer);
    } catch (error) {
        console.error('Error fetching countdown timer info:', error);
    }
});

function initTimer(container, timerConfig) {
    const endDate = new Date(timerConfig.endDate).getTime();

    // Apply styles
    container.style.backgroundColor = timerConfig.displayOptions.backgroundColor;
    container.style.color = timerConfig.displayOptions.textColor;

    // Set position manually if it's placed in a dynamic app block
    if (timerConfig.displayOptions.position === 'bottom') {
        container.style.marginTop = 'auto'; // Just an example, app blocks usually render where they are placed
    }

    const descElement = container.querySelector('.countdown-description');
    if (descElement) {
        descElement.textContent = timerConfig.promotionDescription;
        descElement.style.fontSize = timerConfig.displayOptions.fontSize;
    }

    const valueElements = container.querySelectorAll('.time-value');
    valueElements.forEach(el => el.style.fontSize = timerConfig.displayOptions.fontSize);

    container.style.display = 'flex'; // Show container

    const updateClock = () => {
        const now = new Date().getTime();
        const distance = endDate - now;

        if (distance < 0) {
            clearInterval(interval);
            container.style.display = 'none';
            return;
        }

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        container.querySelector('[data-days]').textContent = days.toString().padStart(2, '0');
        container.querySelector('[data-hours]').textContent = hours.toString().padStart(2, '0');
        container.querySelector('[data-minutes]').textContent = minutes.toString().padStart(2, '0');
        container.querySelector('[data-seconds]').textContent = seconds.toString().padStart(2, '0');

        // Urgency settings
        if (timerConfig.urgencySettings && timerConfig.urgencySettings.enabled) {
            const urgencyDistance = timerConfig.urgencySettings.triggerTimeMinutes * 60 * 1000;
            if (distance <= urgencyDistance) {
                if (timerConfig.urgencySettings.type === 'pulse') {
                    container.classList.add('urgency-pulse');
                } else if (timerConfig.urgencySettings.type === 'banner') {
                    container.classList.add('urgency-banner');
                }
            }
        }
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
}
