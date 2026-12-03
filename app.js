

'use strict';


class GradeConverter {
    /**
     * Переводит 100-балльную оценку в 5-балльную систему
     * @param {number} score - балл от 0 до 100
     * @returns {number} оценка: 5, 4, 3 или 0
     */
    static toFivePoint(score) {
        if (score >= 90) return 5;
        if (score >= 70) return 4;
        if (score >= 60) return 3;
        return 0;
    }

    /**
     * Возвращает букву ECTS
     * @param {number} score - балл от 0 до 100
     * @returns {string} A, B, C или F
     */
    static toECTS(score) {
        if (score >= 90) return 'A';
        if (score >= 70) return 'B';
        if (score >= 60) return 'C';
        return 'F';
    }

    /**
     * Текстовое описание оценки
     * @param {number} fivePoint
     * @returns {string}
     */
    static getDescription(fivePoint) {
        const map = {
            5: 'Отлично',
            4: 'Хорошо',
            3: 'Удовлетворительно',
            0: 'Неудовлетворительно'
        };
        return map[fivePoint] || 'Неизвестно';
    }
}

/**
 * Класс дисциплины
 */
class Subject {
    /**
     * @param {string} name - название дисциплины
     * @param {number} credits - количество кредитов
     * @param {number} hours - академические часы
     * @param {number} semester - номер семестра
     */
    constructor(name, credits = 5, hours = 150, semester = 1) {
        this.name = name;
        this.credits = credits;
        this.hours = hours;
        this.semester = semester;
        this.score = null;
    }

    /**
     * Устанавливает балл с валидацией
     * @param {number|string} value
     * @returns {{valid: boolean, error?: string}}
     */
    setScore(value) {
        if (value === '' || value === null || value === undefined) {
            this.score = null;
            return { valid: false, error: 'Пустое значение' };
        }
        const num = Number(value);
        if (isNaN(num)) {
            this.score = null;
            return { valid: false, error: 'Допускаются только числа' };
        }
        if (num < 0 || num > 100) {
            this.score = null;
            return { valid: false, error: 'Балл должен быть от 0 до 100' };
        }
        this.score = Math.round(num * 100) / 100;
        return { valid: true };
    }

    get fivePoint() {
        return this.score !== null ? GradeConverter.toFivePoint(this.score) : null;
    }

    get ects() {
        return this.score !== null ? GradeConverter.toECTS(this.score) : null;
    }

    get hasDebt() {
        return this.score !== null && this.score < 60;
    }
}

/**
 * Класс учебного плана
 */
class Curriculum {
    constructor() {
        this.semester1 = [
            new Subject('Английский язык 1', 5, 150, 1),
            new Subject('Введение в инженерию', 5, 150, 1),
            new Subject('Математический анализ 1 / Исчисление 1', 5, 150, 1),
            new Subject('Физика 1', 5, 150, 1),
            new Subject('Программирование 1', 5, 150, 1),
            new Subject('Информационные технологии 1', 5, 150, 1)
        ];

        this.semester2 = [
            new Subject('Английский язык 2', 5, 150, 2),
            new Subject('Математический анализ 2 / Исчисление 2', 5, 150, 2),
            new Subject('Физика 2', 5, 150, 2),
            new Subject('Программирование 2', 5, 150, 2),
            new Subject('Информационные технологии 2', 5, 150, 2),
            new Subject('Линейная алгебра', 5, 150, 2)
        ];
    }

    /**
     * Возвращает список дисциплин по режиму
     * @param {'semester'|'year'} mode
     * @returns {Subject[]}
     */
    getSubjects(mode) {
        if (mode === 'year') {
            return [...this.semester1, ...this.semester2];
        }
        return [...this.semester1];
    }
}

/**
 * Калькулятор GPA по формуле ПКМ №824
 */
class GPACalculator {
    /**
     * @param {Subject[]} subjects
     */
    constructor(subjects) {
        this.subjects = subjects;
    }

    /**
     * Рассчитывает GPA
     * @returns {{
     *   gpa: number,
     *   totalCredits: number,
     *   totalHours: number,
     *   earnedCredits: number,
     *   hasAcademicDebt: boolean,
     *   debtSubjects: string[],
     *   canProgress: boolean,
     *   details: Array
     * }}
     */
    calculate() {
        let weightedSum = 0;
        let totalCredits = 0;
        let totalHours = 0;
        let earnedCredits = 0;
        const debtSubjects = [];
        const details = [];

        for (const subj of this.subjects) {
            if (subj.score === null) {
                throw new Error(`Не введён балл по дисциплине: ${subj.name}`);
            }

            const five = subj.fivePoint;
            weightedSum += subj.credits * five;
            totalCredits += subj.credits;
            totalHours += subj.hours;

            if (subj.hasDebt) {
                debtSubjects.push(subj.name);
            } else {
                earnedCredits += subj.credits;
            }

            details.push({
                name: subj.name,
                credits: subj.credits,
                hours: subj.hours,
                score: subj.score,
                fivePoint: five,
                ects: subj.ects,
                description: GradeConverter.getDescription(five),
                hasDebt: subj.hasDebt
            });
        }

        const gpa = totalCredits > 0 ? weightedSum / totalCredits : 0;
        const hasAcademicDebt = debtSubjects.length > 0;
        // Минимальный проходной GPA по стандарту приложения: 2.6
        const canProgress = !hasAcademicDebt && gpa >= 2.6;

        return {
            gpa: Math.round(gpa * 100) / 100,
            totalCredits,
            totalHours,
            earnedCredits,
            hasAcademicDebt,
            debtSubjects,
            canProgress,
            details
        };
    }
}

/**
 * Класс модуля Верификации и Валидации (ISO/IEC 12207)
 */
class VerificationModule {
    constructor() {
        this.tests = [];
    }

    /**
     * Запускает все автоматические тесты
     * @returns {Array<{id: number, name: string, expected: string, actual: string, passed: boolean}>}
     */
    runAll() {
        this.tests = [];
        this._testBoundaryValues();
        this._testInputValidation();
        this._testGPAFormulaSemester();
        this._testGPAFormulaYear();
        this._testAcademicDebt();
        return this.tests;
    }

    _addResult(name, expected, actual, passed) {
        this.tests.push({
            id: this.tests.length + 1,
            name,
            expected: String(expected),
            actual: String(actual),
            passed
        });
    }

    /**
     * Тест 1: Граничные значения шкалы оценок
     */
    _testBoundaryValues() {
        const cases = [
            { score: 59, expected: 0 },
            { score: 60, expected: 3 },
            { score: 69, expected: 3 },
            { score: 70, expected: 4 },
            { score: 89, expected: 4 },
            { score: 90, expected: 5 },
            { score: 100, expected: 5 },
            { score: 0, expected: 0 }
        ];

        let allPassed = true;
        const results = [];
        for (const c of cases) {
            const actual = GradeConverter.toFivePoint(c.score);
            const ok = actual === c.expected;
            if (!ok) allPassed = false;
            results.push(`${c.score}→${actual}`);
        }
        this._addResult(
            'Граничные значения шкалы оценок (59→0, 60→3, 70→4, 90→5, 100→5)',
            'Все граничные точки корректны',
            results.join(', '),
            allPassed
        );
    }

    /**
     * Тест 2: Валидация входных данных
     */
    _testInputValidation() {
        const subj = new Subject('Тестовая дисциплина');
        const cases = [
            { value: -1, shouldFail: true },
            { value: 101, shouldFail: true },
            { value: '', shouldFail: true },
            { value: 'abc', shouldFail: true },
            { value: 50, shouldFail: false },
            { value: 0, shouldFail: false },
            { value: 100, shouldFail: false }
        ];

        let allPassed = true;
        const results = [];
        for (const c of cases) {
            const res = subj.setScore(c.value);
            const failed = !res.valid;
            const ok = failed === c.shouldFail;
            if (!ok) allPassed = false;
            results.push(`${JSON.stringify(c.value)}: ${failed ? 'блок' : 'ок'}`);
        }
        this._addResult(
            'Валидация входных данных (блокировка <0, >100, пустых строк и букв)',
            'Некорректные значения блокируются, корректные принимаются',
            results.join('; '),
            allPassed
        );
    }

    /**
     * Тест 3: Точность формулы GPA за 1 семестр (30 кредитов)
     */
    _testGPAFormulaSemester() {
        // Все предметы по 80 баллов → 4 × 5 × 6 / 30 = 4.00
        const curriculum = new Curriculum();
        const subjects = curriculum.getSubjects('semester');
        subjects.forEach(s => s.setScore(80));
        const calc = new GPACalculator(subjects);
        const result = calc.calculate();
        const expected = 4.00;
        const passed = result.gpa === expected && result.totalCredits === 30;
        this._addResult(
            'Точность формулы GPA за 1 семестр (30 кредитов, все 80 баллов)',
            `GPA = 4.00, кредиты = 30`,
            `GPA = ${result.gpa}, кредиты = ${result.totalCredits}`,
            passed
        );
    }

    /**
     * Тест 4: Точность формулы GPA за учебный год (60 кредитов)
     */
    _testGPAFormulaYear() {
        // 6 предметов по 90 (5) и 6 по 70 (4):
        // (5*5*6 + 4*5*6) / 60 = (150 + 120) / 60 = 4.50
        const curriculum = new Curriculum();
        const subjects = curriculum.getSubjects('year');
        subjects.forEach((s, i) => s.setScore(i < 6 ? 90 : 70));
        const calc = new GPACalculator(subjects);
        const result = calc.calculate();
        const expected = 4.50;
        const passed = result.gpa === expected && result.totalCredits === 60;
        this._addResult(
            'Точность формулы GPA за 1 учебный год (60 кредитов)',
            `GPA = 4.50, кредиты = 60`,
            `GPA = ${result.gpa}, кредиты = ${result.totalCredits}`,
            passed
        );
    }

    /**
     * Тест 5: Определение академической задолженности
     */
    _testAcademicDebt() {
        const curriculum = new Curriculum();
        const subjects = curriculum.getSubjects('semester');
        subjects.forEach((s, i) => s.setScore(i === 2 ? 55 : 85));
        const calc = new GPACalculator(subjects);
        const result = calc.calculate();
        const passed = result.hasAcademicDebt === true && result.debtSubjects.length === 1;
        this._addResult(
            'Определение академической задолженности (балл < 60)',
            'hasAcademicDebt = true, 1 дисциплина',
            `hasAcademicDebt = ${result.hasAcademicDebt}, дисциплин = ${result.debtSubjects.length}`,
            passed
        );
    }
}

/**
 * Главный контроллер приложения
 */
class AppController {
    constructor() {
        this.curriculum = new Curriculum();
        this.mode = null; // 'semester' | 'year'
        this.subjects = [];
        this._bindElements();
        this._bindEvents();
    }

    _bindElements() {
        this.el = {
            university: document.getElementById('university'),
            direction: document.getElementById('direction'),
            step2: document.getElementById('step2'),
            step3: document.getElementById('step3'),
            step4: document.getElementById('step4'),
            step5: document.getElementById('step5'),
            periodGroup: document.getElementById('periodGroup'),
            subjectsContainer: document.getElementById('subjectsContainer'),
            btnCalculate: document.getElementById('btnCalculate'),
            btnReset: document.getElementById('btnReset'),
            btnRunTests: document.getElementById('btnRunTests'),
            testResults: document.getElementById('testResults'),
            testTableBody: document.getElementById('testTableBody'),
            testSummary: document.getElementById('testSummary'),
            verdictBox: document.getElementById('verdictBox'),
            resultGrid: document.getElementById('resultGrid'),
            resultTable: document.getElementById('resultTable')
        };
    }

    _bindEvents() {
        this.el.university.addEventListener('change', () => this._onUniversityChange());
        this.el.direction.addEventListener('change', () => this._onDirectionChange());

        this.el.periodGroup.querySelectorAll('.radio-option').forEach(opt => {
            opt.addEventListener('click', (e) => {
                const input = opt.querySelector('input');
                if (input) {
                    input.checked = true;
                    this._onPeriodChange(input.value);
                }
            });
        });

        this.el.btnCalculate.addEventListener('click', () => this._onCalculate());
        this.el.btnReset.addEventListener('click', () => this._onReset());
        this.el.btnRunTests.addEventListener('click', () => this._onRunTests());
    }

    _onUniversityChange() {
        const val = this.el.university.value;
        if (val) {
            this.el.step2.classList.remove('hidden');
            this.el.direction.disabled = false;
            this.el.direction.value = '';
            this.el.step3.classList.add('hidden');
            this.el.step4.classList.add('hidden');
            this.el.step5.classList.remove('active');
        } else {
            this.el.step2.classList.add('hidden');
            this.el.direction.disabled = true;
            this.el.step3.classList.add('hidden');
            this.el.step4.classList.add('hidden');
            this.el.step5.classList.remove('active');
        }
    }

    _onDirectionChange() {
        const val = this.el.direction.value;
        if (val) {
            this.el.step3.classList.remove('hidden');
            // Сброс выбора периода
            this.el.periodGroup.querySelectorAll('input').forEach(i => i.checked = false);
            this.el.periodGroup.querySelectorAll('.radio-option').forEach(o => o.classList.remove('selected'));
            this.el.step4.classList.add('hidden');
            this.el.step5.classList.remove('active');
            this.mode = null;
        } else {
            this.el.step3.classList.add('hidden');
            this.el.step4.classList.add('hidden');
            this.el.step5.classList.remove('active');
        }
    }

    _onPeriodChange(mode) {
        this.mode = mode;
        this.el.periodGroup.querySelectorAll('.radio-option').forEach(opt => {
            opt.classList.toggle('selected', opt.dataset.value === mode);
        });
        this.subjects = this.curriculum.getSubjects(mode);
        this._renderSubjects();
        this.el.step4.classList.remove('hidden');
        this.el.step5.classList.remove('active');
        this.el.btnCalculate.disabled = true;
    }

    _renderSubjects() {
        const container = this.el.subjectsContainer;
        container.innerHTML = '';

        const renderSemester = (title, list, startIndex) => {
            const titleEl = document.createElement('div');
            titleEl.className = 'semester-title';
            titleEl.textContent = title;
            container.appendChild(titleEl);

            const table = document.createElement('table');
            table.className = 'subjects-table';
            table.innerHTML = `
                <thead>
                    <tr>
                        <th>№</th>
                        <th>Дисциплина</th>
                        <th>Кредиты</th>
                        <th>Часы</th>
                        <th>Баллы (0–100)</th>
                    </tr>
                </thead>
                <tbody></tbody>
            `;
            const tbody = table.querySelector('tbody');

            list.forEach((subj, idx) => {
                const globalIdx = startIndex + idx;
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${globalIdx + 1}</td>
                    <td>${subj.name}</td>
                    <td>${subj.credits}</td>
                    <td>${subj.hours}</td>
                    <td>
                        <input type="number" min="0" max="100" step="1" 
                               data-index="${globalIdx}" 
                               placeholder="0–100"
                               aria-label="Балл по дисциплине ${subj.name}">
                    </td>
                `;
                tbody.appendChild(tr);
            });

            container.appendChild(table);
        };

        if (this.mode === 'semester') {
            renderSemester('1-й семестр (30 кредитов)', this.subjects, 0);
        } else {
            renderSemester('1-й семестр (30 кредитов)', this.subjects.slice(0, 6), 0);
            renderSemester('2-й семестр (30 кредитов)', this.subjects.slice(6), 6);
        }

        // Привязка событий ввода
        container.querySelectorAll('input[type="number"]').forEach(input => {
            input.addEventListener('input', () => this._onScoreInput());
            input.addEventListener('change', () => this._onScoreInput());
        });
    }

    _onScoreInput() {
        const inputs = this.el.subjectsContainer.querySelectorAll('input[type="number"]');
        let allValid = true;

        inputs.forEach(input => {
            const idx = parseInt(input.dataset.index, 10);
            const result = this.subjects[idx].setScore(input.value);
            if (!result.valid && input.value !== '') {
                input.style.borderColor = '#dc2626';
                allValid = false;
            } else {
                input.style.borderColor = '';
                if (input.value === '') allValid = false;
            }
        });

        // Проверяем, что все поля заполнены корректно
        const allFilled = this.subjects.every(s => s.score !== null);
        this.el.btnCalculate.disabled = !allFilled;
    }

    _onCalculate() {
        try {
            // Финальная проверка
            for (const subj of this.subjects) {
                if (subj.score === null) {
                    alert('Заполните баллы по всем дисциплинам (от 0 до 100).');
                    return;
                }
            }

            const calculator = new GPACalculator(this.subjects);
            const result = calculator.calculate();
            this._renderResults(result);
            this.el.step5.classList.add('active');
            this.el.step5.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (err) {
            alert('Ошибка расчёта: ' + err.message);
        }
    }

    _renderResults(result) {
        // Вердикт
        const verdictBox = this.el.verdictBox;
        if (result.hasAcademicDebt) {
            verdictBox.innerHTML = `
                <div class="verdict danger">
                    <span style="font-size: 1.4rem;">⚠</span>
                    <div>
                        <strong>Академическая задолженность</strong><br>
                        Обнаружены дисциплины с баллом ниже 60. Требуется повторное изучение (Retake): 
                        ${result.debtSubjects.join(', ')}.
                        Перевод на следующий курс невозможен до ликвидации задолженности.
                    </div>
                </div>
            `;
        } else if (result.canProgress) {
            verdictBox.innerHTML = `
                <div class="verdict success">
                    <span style="font-size: 1.4rem;">✓</span>
                    <div>
                        <strong>Официальный вердикт: Перевод разрешён</strong><br>
                        GPA ${result.gpa} ≥ 2.6. Академическая задолженность отсутствует. 
                        Студент может быть переведён на следующий курс в соответствии с государственным стандартом.
                    </div>
                </div>
            `;
        } else {
            verdictBox.innerHTML = `
                <div class="verdict warning">
                    <span style="font-size: 1.4rem;">!</span>
                    <div>
                        <strong>GPA ниже минимального порога</strong><br>
                        Текущий GPA ${result.gpa} &lt; 2.6. Академическая задолженность отсутствует, 
                        однако для перевода на следующий курс требуется GPA не ниже 2.6.
                    </div>
                </div>
            `;
        }

        // Сводка
        this.el.resultGrid.innerHTML = `
            <div class="result-item">
                <div class="label">GPA</div>
                <div class="value ${result.gpa >= 2.6 && !result.hasAcademicDebt ? 'success' : 'danger'}">${result.gpa.toFixed(2)}</div>
            </div>
            <div class="result-item">
                <div class="label">Набранные кредиты</div>
                <div class="value">${result.earnedCredits} / ${result.totalCredits}</div>
            </div>
            <div class="result-item">
                <div class="label">Всего часов</div>
                <div class="value">${result.totalHours}</div>
            </div>
            <div class="result-item">
                <div class="label">Академ. задолженность</div>
                <div class="value ${result.hasAcademicDebt ? 'danger' : 'success'}">${result.hasAcademicDebt ? 'Да' : 'Нет'}</div>
            </div>
        `;

        // Таблица деталей
        const tbody = this.el.resultTable.querySelector('tbody');
        tbody.innerHTML = '';
        result.details.forEach((d, i) => {
            const tr = document.createElement('tr');
            const gradeClass = `grade-${d.fivePoint}`;
            tr.innerHTML = `
                <td>${i + 1}</td>
                <td>${d.name}${d.hasDebt ? ' <span style="color:#dc2626;font-weight:600;">(задолженность)</span>' : ''}</td>
                <td>${d.credits}</td>
                <td>${d.score}</td>
                <td><span class="grade-badge ${gradeClass}">${d.fivePoint}</span></td>
                <td><span class="grade-badge ${gradeClass}">${d.ects}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    _onReset() {
        this.subjects.forEach(s => s.score = null);
        this.el.subjectsContainer.querySelectorAll('input[type="number"]').forEach(input => {
            input.value = '';
            input.style.borderColor = '';
        });
        this.el.btnCalculate.disabled = true;
        this.el.step5.classList.remove('active');
    }

    _onRunTests() {
        const vv = new VerificationModule();
        const results = vv.runAll();

        const tbody = this.el.testTableBody;
        tbody.innerHTML = '';

        let passedCount = 0;
        results.forEach(t => {
            if (t.passed) passedCount++;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${t.id}</td>
                <td>${t.name}</td>
                <td>${t.expected}</td>
                <td>${t.actual}</td>
                <td class="${t.passed ? 'test-pass' : 'test-fail'}">${t.passed ? 'PASS' : 'FAIL'}</td>
            `;
            tbody.appendChild(tr);
        });

        this.el.testSummary.innerHTML = passedCount === results.length
            ? `<span style="color: var(--success);">✓ Все ${results.length} тестов пройдены успешно. Система верифицирована.</span>`
            : `<span style="color: var(--danger);">✗ Пройдено ${passedCount} из ${results.length} тестов. Требуется проверка.</span>`;

        this.el.testResults.classList.remove('hidden');
        this.el.testResults.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    new AppController();
});
