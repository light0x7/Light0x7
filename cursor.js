(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!finePointer || reducedMotion) {
        return;
    }

    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span class="custom-cursor__badge"></span><span class="custom-cursor__tooltip"><span class="custom-cursor__label"></span><span class="custom-cursor__hint">CLICK TO COPY</span></span>';
    document.body.append(cursor);
    document.body.classList.add('has-custom-cursor');

    const label = cursor.querySelector('.custom-cursor__label');
    const hint = cursor.querySelector('.custom-cursor__hint');
    const defaultHint = 'CLICK TO COPY';
    let activeTarget = null;
    let hintTimeout;

    const getInteractiveTarget = (target) => {
        if (!(target instanceof Element)) {
            return null;
        }

        const interactive = target.closest('a, button, [role="button"]');
        return interactive && !interactive.closest('.bottom-nav') ? interactive : null;
    };

    const getTargetText = (target) => {
        return (target.getAttribute('aria-label') || target.innerText || target.textContent || '')
            .replace(/\s+/g, ' ')
            .trim();
    };

    const getCopyText = (target) => {
        return target.matches('a[href]') ? getTargetText(target) : '';
    };

    const getHint = (target) => {
        if (target.dataset.cursorHint) {
            return target.dataset.cursorHint;
        }
        return target.matches('a[href]') ? defaultHint : 'OPEN';
    };

    const copyText = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();

        if (!copied) {
            throw new Error('Clipboard copy was rejected.');
        }
    };

    document.addEventListener('pointermove', (event) => {
        const target = getInteractiveTarget(event.target);

        if (target !== activeTarget) {
            activeTarget = target;
            cursor.classList.toggle('is-hovering', Boolean(target));
            if (target) {
                label.textContent = getTargetText(target);
                hint.textContent = getHint(target);
            }
        }

        const badge = cursor.querySelector('.custom-cursor__badge');
        const tooltip = cursor.querySelector('.custom-cursor__tooltip');
        const badgeWidth = badge.offsetWidth;
        const badgeHeight = badge.offsetHeight;
        const tooltipWidth = tooltip.offsetWidth;
        const tooltipHeight = tooltip.offsetHeight;
        const left = Math.max(0, Math.min(event.clientX - badgeWidth / 2, window.innerWidth - badgeWidth));
        const top = Math.max(0, Math.min(event.clientY - badgeHeight / 2, window.innerHeight - badgeHeight));

        cursor.style.left = `${left}px`;
        cursor.style.top = `${top}px`;
        cursor.classList.toggle('is-flipped', event.clientX + tooltipWidth + 16 > window.innerWidth);
        cursor.classList.toggle('is-raised', event.clientY + tooltipHeight / 2 > window.innerHeight - 8);
        cursor.classList.add('is-visible');
    });

    document.addEventListener('pointerout', (event) => {
        if (!activeTarget || activeTarget.contains(event.relatedTarget)) {
            return;
        }

        activeTarget = null;
        cursor.classList.remove('is-hovering');
    });

    document.addEventListener('click', (event) => {
        const target = getInteractiveTarget(event.target);
        const text = target && getCopyText(target);
        if (!text) {
            return;
        }

        window.clearTimeout(hintTimeout);
        copyText(text).then(() => {
            hint.textContent = 'COPIED';
            hintTimeout = window.setTimeout(() => {
                hint.textContent = defaultHint;
            }, 1400);
        }, (error) => {
            hint.textContent = 'COPY FAILED';
            console.error('Could not copy the selected portfolio text.', error);
        });
    });

    document.addEventListener('pointerleave', () => {
        cursor.classList.remove('is-visible', 'is-hovering', 'is-flipped', 'is-raised');
        activeTarget = null;
    });
})();
