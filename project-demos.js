(() => {
    const appendOutput = (output, text, tone) => {
        const line = document.createElement('p');
        line.textContent = text;
        if (tone) {
            line.className = `terminal-${tone}`;
        }
        output.append(line);
        output.scrollTop = output.scrollHeight;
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

    document.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) {
            return;
        }

        const copyButton = event.target.closest('[data-copy-source]');
        if (copyButton) {
            const source = document.querySelector(`[data-source-code="${copyButton.dataset.copySource}"]`);
            if (!source) {
                console.error(`Source code not found for "${copyButton.dataset.copySource}".`);
                return;
            }

            const originalText = copyButton.textContent;
            copyText(source.textContent).then(() => {
                copyButton.textContent = 'Copied';
                window.setTimeout(() => {
                    copyButton.textContent = originalText;
                }, 1400);
            }, (error) => {
                copyButton.textContent = 'Copy failed';
                console.error('Could not copy the project source code.', error);
                window.setTimeout(() => {
                    copyButton.textContent = originalText;
                }, 1800);
            });
        }
    });

    document.querySelectorAll('[data-terminal]').forEach((terminal) => {
        const projectId = terminal.dataset.terminal;
        const output = terminal.querySelector('[data-terminal-output]');
        const form = terminal.querySelector('[data-terminal-form]');
        const input = terminal.querySelector('[data-terminal-input]');
        const runButton = terminal.querySelector('[data-terminal-run]');
        const status = terminal.querySelector('[data-terminal-status]');
        const stopButton = terminal.querySelector('[data-terminal-stop]');
        let running = projectId === 'calculator';
        let secretNumber = 0;
        let attempts = 0;
        let awaitingChoice = false;

        const setStatus = (text) => {
            status.textContent = text;
        };

        const startGuessingGame = () => {
            secretNumber = Math.floor(Math.random() * 100) + 1;
            attempts = 0;
            running = true;
            output.replaceChildren();
            appendOutput(output, '=== Number Guessing Game ===');
            appendOutput(output, 'I have picked a number between 1 and 100.');
            appendOutput(output, 'Enter your guess:');
            input.disabled = false;
            input.value = '';
            input.focus();
            runButton.textContent = 'Guess';
            setStatus('RUNNING');
        };

        const runCalculator = (expression) => {
            const numberPattern = '([-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[-+]?\\d+)?)';
            const match = expression.match(new RegExp(`^\\s*${numberPattern}\\s*(\\S)\\s*${numberPattern}\\s*$`, 'i'));
            if (!match) {
                appendOutput(output, 'Invalid input format. Use: [number] [operator] [number]', 'error');
                return false;
            }

            const first = Number(match[1]);
            const operator = match[2];
            const second = Number(match[3]);
            let result;

            switch (operator) {
                case '+': result = first + second; break;
                case '-': result = first - second; break;
                case '*': result = first * second; break;
                case '/':
                    if (second === 0) {
                        appendOutput(output, 'Error: Division by zero is not allowed.', 'error');
                        return true;
                    }
                    result = first / second;
                    break;
                default:
                    appendOutput(output, `Error: Unsupported operator '${operator}'. Use +, -, *, or /.`, 'error');
                    return true;
            }

            appendOutput(output, `Result: ${result}`, 'success');
            return true;
        };

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const value = input.value.trim();

            if (projectId === 'calculator') {
                if (!running) {
                    running = true;
                    awaitingChoice = false;
                    output.replaceChildren();
                    appendOutput(output, '=== C++ Console Calculator ===');
                    setStatus('RUNNING');
                }

                if (awaitingChoice) {
                    if (/^y$/i.test(value)) {
                        awaitingChoice = false;
                        appendOutput(output, 'Enter an expression (e.g., 10.5 + 4):');
                    } else if (/^n$/i.test(value)) {
                        running = false;
                        awaitingChoice = false;
                        appendOutput(output, 'Calculator closed.');
                        setStatus('FINISHED');
                    } else {
                        appendOutput(output, 'Please enter y or n.', 'error');
                    }
                    input.value = '';
                    if (running) {
                        input.focus();
                    }
                    return;
                }

                if (!value) {
                    appendOutput(output, 'Enter an expression (e.g., 10.5 + 4):');
                    input.focus();
                    return;
                }

                appendOutput(output, `> ${value}`);
                if (runCalculator(value)) {
                    awaitingChoice = true;
                    appendOutput(output, 'Do another calculation? (y/n):');
                } else {
                    appendOutput(output, 'Enter an expression (e.g., 10.5 + 4):');
                }
                input.value = '';
                input.focus();
                return;
            }

            if (!running) {
                startGuessingGame();
                return;
            }

            if (!/^[+-]?\d+$/.test(value)) {
                appendOutput(output, 'Please enter a valid whole number.', 'error');
                input.value = '';
                input.focus();
                return;
            }

            const guess = Number(value);
            attempts += 1;
            appendOutput(output, `> ${guess}`);

            if (guess < 1 || guess > 100) {
                appendOutput(output, 'Out of bounds! Guess between 1 and 100.', 'error');
            } else if (guess < secretNumber) {
                appendOutput(output, 'Too low! Try again.');
            } else if (guess > secretNumber) {
                appendOutput(output, 'Too high! Try again.');
            } else {
                appendOutput(output, `Correct! You guessed ${secretNumber} in ${attempts} attempts.`, 'success');
                running = false;
                input.disabled = true;
                runButton.textContent = 'Play again';
                setStatus('FINISHED');
            }

            input.value = '';
            if (running) {
                input.focus();
            }
        });

        stopButton.addEventListener('click', () => {
            if (projectId === 'calculator') {
                running = false;
                awaitingChoice = false;
                appendOutput(output, 'Calculator stopped.');
                setStatus('STOPPED');
            } else {
                running = false;
                input.disabled = true;
                runButton.textContent = 'Start';
                appendOutput(output, 'Game stopped.');
                setStatus('STOPPED');
            }
        });
    });
})();
