// ==UserScript==
// @name         UCAS课程自动评估脚本
// @namespace    http://tampermonkey.net/
// @version      3.1
// @description  自动填写国科大课程和教师评估问卷，支持随机评语和单题换句
// @author       LilanChen
// @homepageURL  https://github.com/21White/UCAS-Course-Evaluate-SillyTool
// @icon         https://www.urongda.com/_next/image?url=%2Flogos%2Fnormal%2Fmedium%2Funiversity-of-chinese-academy-of-sciences-logo-1024px.png&w=640&q=75
// @match        *://*.ucas.ac.cn/evaluate/*
// @match        *://*.ucas.ac.cn:*/evaluate/*
// @grant        none
// @license      MIT
// ==/UserScript==

/*
 * 修改者：ensemble（基于原版 3.0 修改）
 *
 * 修改记录
 * 4.0   为 5 道课程评估文字题和 2 道教师评估文字题各添加 3 个模板，
 *        每个模板提供 5 个备选词。每次填写时，各题独立抽取模板和词语。
 *        关闭填写完成提示后，光标自动移到验证码输入框，方便手动输入。
 *        每道文字题旁新增「换一句」按钮。点击后只替换该题的评语；
 *        有其他候选时，新评语与当前内容不同。
 *感谢前人伟大的开源！
 */

(function() {
    'use strict';

    // 评价内容配置 - 按顺序匹配
    const legacyDefaults = {
        course: [
            '这门课程我最喜欢它深入浅出的讲解方式，理论与实践紧密结合，让我在轻松氛围中扎实掌握核心知识，收获满满。',
            '建议增加更多互动式教学环节，丰富案例分析，并优化课程节奏，以进一步提升学习参与度和知识吸收效率。',
            '我平均每周在这门课程上花费约6小时，包括听课、完成作业和复习预习，时间投入合理，学习节奏适中。',
            '在参与这门课之前，我对这个学科领域了解较少，兴趣一般，但课程生动的内容和实用的应用激发了我深入学习的热情。',
            '我始终保持全勤，积极参与课堂讨论，主动回答问题，与老师同学互动频繁，展现出高度的投入和良好的学习态度。'
        ],
        teacher: [
            '我最喜欢老师清晰的逻辑讲解和生动的案例分析，这种富有情感的授课方式让复杂知识变得易于理解，启发思考。',
            '老师专业素养高，讲解清晰，建议继续保持互动式教学，并适当拓展前沿知识，进一步提升课程的深度与广度。'
        ]
    };

    const defaultTemplates = {
    "course": [
        "我最喜欢课上的【案例分析|例题讲解|实验演示|论文讨论|随堂练习】环节。听完以后，我能试着用自己的话把原理讲一遍。\n这门课有个细节我很喜欢：讲新概念前，会先从【一个实际问题|一个生活现象|一组实验数据|一段研究经历|一个常见误区】讲起，让我知道为什么要学它。\n对我帮助最大的是【课件里的示意图|板书上的推导|课堂上的例题|作业里的提示|每章末尾的小结】。课后碰到没弄懂的地方，我知道可以从哪里重新梳理。",
        "希望讲完难点后，能留几分钟让我们【独立做道小题|复述一下思路|和同桌核对结果|整理刚才的推导|把疑问写下来】，这样也容易发现自己究竟卡在哪一步。\n如果课后能提供一份【易错点清单|习题思路说明|章节知识提纲|拓展阅读书单|关键术语对照表】，我复习时会更有针对性。\n有些地方我听第一遍时跟得比较吃力。遇到【连续推导公式|首次引入术语|比较相近概念|分析复杂案例|解释实验结果】时，希望能放慢一点。",
        "算上听课和课后复习，我平均每周大约投入【2 小时|4 小时|6 小时|8 小时|10 小时】。\n我的投入主要集中在上课和完成作业上，两项合起来平均每周约【3 小时|4 小时|5 小时|6 小时|7 小时】。\n有作业的那几周会忙一些。把上课也算进去，整个学期平均下来，每周大概是【3 至 4 小时|4 至 5 小时|5 至 6 小时|6 至 7 小时|7 至 8 小时】。",
        "选课前，我通过【本科课程|课外阅读|科研项目|线上公开课|一次学术讲座】接触过这个领域，觉得有意思，想借这门课系统学一遍。\n我选课时对这个方向了解不多，最初吸引我的是【课程简介里的一个问题|同学提到的一个案例|老师介绍的一项应用|书上读到的一段讨论|自己做项目时遇到的一个难题】。\n我之前学过一些基础内容，当时最想弄清楚的是【一个公式该怎么用|两种方法有什么区别|实验结果该怎么解释|理论在什么条件下成立|实际问题该从哪里入手】，所以选了这门课。",
        "这门课我每次都按时到课。课堂上，我参与得最多的是【小组讨论|随堂练习|案例分析|实验操作|课堂问答】。\n个别课次我请过假，之后通过【阅读课件|借阅同学的笔记|观看课程回放|向老师请教|重做课堂例题】补上了当堂内容。平时到课时，我会把没听懂的地方记下来。\n我按课表到课，主动发言比较少。听课时，我通常会【先自己算一遍|记下有疑问的步骤|对照课件做标注|用自己的话写个小结|跟着老师画示意图】，看看自己有没有跟上。"
    ],
    "teacher": [
        "我喜欢老师讲难点时先【举个具体例子|画一张示意图|提出一个问题|回顾前置知识|演示一遍过程】，再带我们一步步分析。这样我比较容易跟上。\n老师答疑时会先让我说说自己的思路，再指出【我漏掉的条件|我混淆的概念|推理中跳过的一步|例子不适用的原因|结果不合理的地方】。这种讲法让我知道下次该怎么检查。\n我印象比较深的是，老师会把【公式和图像|理论和实验|原题和变式|方法和适用条件|错误解法和正确思路】放在一起讲。听完之后，两者之间的联系就清楚多了。",
        "建议老师在【推完一个公式|讲完一道例题|演示完一个实验|比较完两种方法|分析完一个案例】之后稍微停一下，给大家留一点整理思路和提问的时间。\n讲评作业时，希望老师能选一两份有代表性的解答，具体说说【第一步该怎么想|哪一步最容易出错|还有哪些解法|结论该怎么验证|条件变化后该怎么做】。\n我很喜欢老师结合实例的讲法。如果时间允许，希望能再讲一个【贴近日常生活|来自真实项目|容易得出错误结论|需要综合前后两章知识|刚好处在适用边界上】的例子，让我们看看同一种方法能用到什么程度。"
    ]
};
    const storageKey = 'ucasEvaluationTemplatesV4';
    function defaultConfig() {
        return { course: [...defaultTemplates.course], teacher: [...defaultTemplates.teacher] };
    }

    function pick(items) {
        return items[Math.floor(Math.random() * items.length)];
    }

    function templateLines(source) {
        return source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    }

    function renderLine(line, choose) {
        return line.replace(/【([^【】]+)】/g, (slot, words) => {
            const options = words.split('|').map(word => word.trim()).filter(Boolean);
            return options.length ? choose(options) : slot;
        });
    }

    function drawAnswer(source) {
        const lines = templateLines(source);
        return lines.length ? renderLine(pick(lines), pick) : '';
    }

    function drawDifferentAnswer(source, current) {
        const lines = templateLines(source);
        if (!lines.length) return '';
        for (let attempt = 0; attempt < 12; attempt++) {
            const answer = renderLine(pick(lines), pick);
            if (answer !== current) return answer;
        }

        // 即使模板重复或仅有一个可替换词，也能在有限步内找到另一句。
        for (const line of lines) {
            const slots = [];
            const first = renderLine(line, options => {
                slots.push(options);
                return options[0];
            });
            if (first !== current) return first;
            for (const [index, options] of slots.entries()) {
                for (const other of options.slice(1)) {
                    let pos = 0;
                    const candidate = renderLine(line, words => pos++ === index ? other : words[0]);
                    if (candidate !== current) return candidate;
                }
            }
        }
        return '';
    }

    let evaluationTexts = defaultConfig();

    // 单选题和多选题配置（通过关键词匹配）
    let radioCheckboxConfig = {
        courseRadios: [
            {
                keywords: ['教室', '舒适度', '大小'],
                selectOptions: ['教室大小合适', '教室电脑和投影效果好']
            }
        ],
        courseCheckboxes: [
            {
                keywords: ['修读原因', '原因'],
                selectOptions: ['自己需求和兴趣', '口碑好', '时间适宜']
            }
        ]
    };

    // ==================== 填写功能函数 ====================

    // 增强的输入框填充函数（支持 input 和 textarea）
    function fillInput(element, text) {
        if (!element || !text) return false;

        try {
            // 方法1: 直接设置值
            element.value = text;

            // 方法2: 使用原生setter
            const elementType = element.tagName.toLowerCase();
            let nativeSetter;

            if (elementType === 'textarea') {
                nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLTextAreaElement.prototype, "value"
                ).set;
            } else if (elementType === 'input') {
                nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype, "value"
                ).set;
            }

            if (nativeSetter) {
                nativeSetter.call(element, text);
            }

            // 方法3: 触发多种事件
            const events = ['input', 'change', 'blur', 'keyup', 'keydown', 'focus'];
            events.forEach(eventType => {
                const event = new Event(eventType, { bubbles: true, cancelable: true });
                element.dispatchEvent(event);
            });

            // 方法4: 触发InputEvent
            const inputEvent = new InputEvent('input', {
                bubbles: true,
                cancelable: true,
                inputType: 'insertText',
                data: text
            });
            element.dispatchEvent(inputEvent);

            // 聚焦和失焦
            element.focus();
            setTimeout(() => {
                element.blur();
                // 再次验证是否填充成功
                if (element.value !== text) {
                    element.value = text;
                    element.dispatchEvent(new Event('input', { bubbles: true }));
                    element.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }, 100);

            console.log(`✓ 成功填入: "${text}" 到元素 ${element.id || element.name || '(无ID)'}`);
            return true;
        } catch (e) {
            console.error('填充输入框失败:', e);
            return false;
        }
    }

    // 增强的文本框填充函数
    function fillTextArea(element, text) {
        return fillInput(element, text);
    }

    // 获取页面上所有可填写的文本框（排除配置面板的）
    function getPageTextAreas() {
        const allTextareas = Array.from(document.querySelectorAll('textarea'));
        return allTextareas.filter(ta => !ta.id.startsWith('config_'));
    }

    function addRedrawButtons() {
        const path = window.location.pathname;
        const type = path.includes('/evaluateCourse') ? 'course' :
            path.includes('/evaluateTeacher') ? 'teacher' : null;
        if (!type) return;

        for (const field of getPageTextAreas()) {
            if (field.nextElementSibling?.classList.contains('ucas-redraw')) continue;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ucas-redraw';
            button.textContent = '换一句';
            button.style.cssText = 'margin: 4px 8px; padding: 2px 8px; cursor: pointer;';
            button.onclick = () => {
                const index = getPageTextAreas().indexOf(field);
                const source = evaluationTexts[type][index] || '';
                const answer = drawDifferentAnswer(source, field.value);
                if (answer) fillTextArea(field, answer);
                else alert('这道题没有其他候选答案，可在「设置评价内容」中添加模板或备选词。');
            };
            field.after(button);
        }
    }

    // 智能选择单选题和多选题
    function selectRadiosAndCheckboxes(isCoursePage) {
        const config = isCoursePage ?
            { radios: radioCheckboxConfig.courseRadios, checkboxes: radioCheckboxConfig.courseCheckboxes } :
            { radios: [], checkboxes: [] };

        let selectedCount = 0;

        config.radios.forEach(radioConfig => {
            const allLabels = document.querySelectorAll('label, td, th, div, span');
            let questionElement = null;

            for (let label of allLabels) {
                const text = label.textContent || '';
                if (radioConfig.keywords.some(kw => text.includes(kw))) {
                    questionElement = label;
                    break;
                }
            }

            if (questionElement) {
                console.log(`  找到单选题: "${questionElement.textContent.substring(0, 30)}..."`);

                let radioGroup = questionElement.closest('tr, div, fieldset');
                if (!radioGroup) radioGroup = questionElement.parentElement;

                const radios = radioGroup ? radioGroup.querySelectorAll('input[type="radio"]') : [];

                radioConfig.selectOptions.forEach(optionText => {
                    for (let radio of radios) {
                        const radioLabel = document.querySelector(`label[for="${radio.id}"]`) ||
                                         radio.closest('label') ||
                                         radio.parentElement;

                        if (radioLabel && radioLabel.textContent.includes(optionText)) {
                            radio.checked = true;
                            radio.dispatchEvent(new Event('change', { bubbles: true }));
                            console.log(`    ✓ 选择: ${optionText}`);
                            selectedCount++;
                            break;
                        }
                    }
                });
            }
        });

        config.checkboxes.forEach(checkboxConfig => {
            const allLabels = document.querySelectorAll('label, td, th, div, span');
            let questionElement = null;

            for (let label of allLabels) {
                const text = label.textContent || '';
                if (checkboxConfig.keywords.some(kw => text.includes(kw))) {
                    questionElement = label;
                    break;
                }
            }

            if (questionElement) {
                console.log(`  找到多选题: "${questionElement.textContent.substring(0, 30)}..."`);

                let checkboxGroup = questionElement.closest('tr, div, fieldset');
                if (!checkboxGroup) checkboxGroup = questionElement.parentElement;

                const checkboxes = checkboxGroup ? checkboxGroup.querySelectorAll('input[type="checkbox"]') : [];

                checkboxConfig.selectOptions.forEach(optionText => {
                    for (let checkbox of checkboxes) {
                        const checkboxLabel = document.querySelector(`label[for="${checkbox.id}"]`) ||
                                             checkbox.closest('label') ||
                                             checkbox.parentElement;

                        if (checkboxLabel && checkboxLabel.textContent.includes(optionText)) {
                            checkbox.checked = true;
                            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
                            console.log(`    ✓ 选择: ${optionText}`);
                            selectedCount++;
                            break;
                        }
                    }
                });
            }
        });

        return selectedCount;
    }

    // ==================== UI 界面 ====================

    // 创建配置面板
    const configPanel = document.createElement('div');
    configPanel.style.cssText = `
        position: fixed;
        top: 100px;
        right: 10px;
        width: 450px;
        padding: 15px;
        background-color: white;
        border: 1px solid #ccc;
        border-radius: 5px;
        z-index: 9998;
        display: none;
        max-height: 80vh;
        overflow-y: auto;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    `;

    function generateConfigPanelHTML() {
        return `
            <h3 style="margin-top: 0;">评价内容设置</h3>
            <p style="color: #2196F3; margin: 5px 0 15px 0; font-size: 13px;">
                每题每行一条模板。点击自动填写时会随机选一行，再从【词一|词二】中随机选词。只留一行普通文字即可固定答案。
            </p>
            <div style="margin-bottom: 20px;">
                <h4 style="margin-bottom: 10px;">课程评价（共${evaluationTexts.course.length}条）：</h4>
                ${evaluationTexts.course.map((text, index) => `
                    <div style="margin-bottom: 10px;">
                        <p style="margin: 5px 0;">评价 ${index + 1}：</p>
                        <textarea id="config_course_${index}" class="eval-textarea"
                            style="width: 100%; height: 120px; padding: 5px; border: 1px solid #ddd; border-radius: 3px;">${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</textarea>
                    </div>
                `).join('')}
                <button id="addCourse" style="padding: 5px 15px; background-color: #4CAF50;
                    color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 5px;">
                    ➕ 添加课程评价
                </button>
            </div>
            <div style="margin-bottom: 20px;">
                <h4 style="margin-bottom: 10px;">教师评价（共${evaluationTexts.teacher.length}条）：</h4>
                ${evaluationTexts.teacher.map((text, index) => `
                    <div style="margin-bottom: 10px;">
                        <p style="margin: 5px 0;">评价 ${index + 1}：</p>
                        <textarea id="config_teacher_${index}" class="eval-textarea"
                            style="width: 100%; height: 120px; padding: 5px; border: 1px solid #ddd; border-radius: 3px;">${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</textarea>
                    </div>
                `).join('')}
                <button id="addTeacher" style="padding: 5px 15px; background-color: #4CAF50;
                    color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 5px;">
                    ➕ 添加教师评价
                </button>
            </div>
            <div style="text-align: center; margin-bottom: 15px;">
                <button id="saveConfig" style="padding: 8px 20px; background-color: #4CAF50;
                    color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">
                    💾 保存设置
                </button>
                <button id="resetConfig" style="padding: 8px 20px; background-color: #FF9800;
                    color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">
                    🔄 重置默认
                </button>
                <button id="clearConfig" style="padding: 8px 20px; background-color: #f44336;
                    color: white; border: none; border-radius: 4px; cursor: pointer;">
                    🗑️ 清除配置
                </button>
            </div>
            <div style="padding: 10px; background-color: #f0f0f0; border-radius: 4px;">
                <button id="debugButton" style="padding: 6px 15px; background-color: #9C27B0;
                    color: white; border: none; border-radius: 4px; cursor: pointer; width: 100%;">
                    🔍 调试模式 - 查看页面元素
                </button>
            </div>
        `;
    }

    configPanel.innerHTML = generateConfigPanelHTML();

    // 创建自动填写按钮
    const autoButton = document.createElement('button');
    autoButton.innerText = '✨ 自动填写评估';
    autoButton.style.cssText = `
        position: fixed;
        top: 80px;
        right: 10px;
        z-index: 9999;
        padding: 10px 15px;
        background-color: #18d822ff;
        color: white;
        border: none;
        border-radius: 20px;
        cursor: pointer;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;

    // 创建设置按钮
    const configButton = document.createElement('button');
    configButton.innerText = '⚙️ 设置评价内容';
    configButton.style.cssText = `
        position: fixed;
        top: 130px;
        right: 10px;
        z-index: 9999;
        padding: 10px 15px;
        background-color: #514f4fff;
        color: white;
        border: none;
        border-radius: 20px;
        cursor: pointer;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;

    // 设置按钮点击事件
    configButton.onclick = function() {
        if (configPanel.style.display === 'none') {
            configPanel.innerHTML = generateConfigPanelHTML();
            configPanel.style.display = 'block';
        } else {
            configPanel.style.display = 'none';
        }
    };

    // 事件委托处理
    document.addEventListener('click', function(e) {
        if (e.target && e.target.id === 'saveConfig') {
            evaluationTexts.course = [];
            evaluationTexts.teacher = [];

            let i = 0;
            while (true) {
                const textarea = document.getElementById(`config_course_${i}`);
                if (!textarea) break;
                evaluationTexts.course.push(textarea.value);
                i++;
            }

            i = 0;
            while (true) {
                const textarea = document.getElementById(`config_teacher_${i}`);
                if (!textarea) break;
                evaluationTexts.teacher.push(textarea.value);
                i++;
            }

            localStorage.setItem(storageKey, JSON.stringify(evaluationTexts));
            configPanel.style.display = 'none';
            alert('✅ 设置已保存！');
        }

        else if (e.target && e.target.id === 'resetConfig') {
            evaluationTexts = defaultConfig();
            localStorage.setItem(storageKey, JSON.stringify(evaluationTexts));
            configPanel.innerHTML = generateConfigPanelHTML();
            alert('✅ 已重置为默认配置！');
        }

        else if (e.target && e.target.id === 'clearConfig') {
            evaluationTexts = {
                course: [''],
                teacher: ['']
            };
            localStorage.setItem(storageKey, JSON.stringify(evaluationTexts));
            configPanel.innerHTML = generateConfigPanelHTML();
            alert('✅ 配置已清除！');
        }

        else if (e.target && e.target.id === 'addCourse') {
            evaluationTexts.course.push('');
            configPanel.innerHTML = generateConfigPanelHTML();
        }

        else if (e.target && e.target.id === 'addTeacher') {
            evaluationTexts.teacher.push('');
            configPanel.innerHTML = generateConfigPanelHTML();
        }

        else if (e.target && e.target.id === 'debugButton') {
            console.log('=== 页面元素调试信息 ===');

            const textareas = getPageTextAreas();
            console.log(`📝 找到 ${textareas.length} 个可填写的 textarea:`);
            textareas.forEach((ta, idx) => {
                console.log(`  [${idx}] ID: "${ta.id}", Name: "${ta.name}", 当前值长度: ${ta.value.length}`);
            });

            const textInputs = document.querySelectorAll('input[type="text"]');
            console.log(`📝 找到 ${textInputs.length} 个 text input:`);
            textInputs.forEach((inp, idx) => {
                console.log(`  [${idx}] ID: "${inp.id}", Name: "${inp.name}"`);
            });

            const radios = document.querySelectorAll('input[type="radio"]');
            console.log(`🔘 找到 ${radios.length} 个单选按钮`);

            const checkboxes = document.querySelectorAll('input[type="checkbox"]');
            console.log(`☑️ 找到 ${checkboxes.length} 个多选框`);

            alert('📊 调试信息已输出到控制台！\n请按 F12（Mac 上为 ⌘+⌥+I）打开开发者工具查看 Console 标签页。');
        }
    });

    // 从localStorage加载配置
    try {
        const saved = localStorage.getItem(storageKey);
        const raw = saved ?? localStorage.getItem('evaluationTexts');
        if (raw) {
            const config = JSON.parse(raw);
            for (const type of ['course', 'teacher']) {
                if (!Array.isArray(config?.[type]) || !config[type].every(item => typeof item === 'string')) continue;
                evaluationTexts[type] = config[type].map((item, i) =>
                    saved === null && item === legacyDefaults[type][i] ? defaultTemplates[type][i] : item
                );
            }
        }
    } catch (err) {
        console.warn('无法读取已存设置，使用内置模板。', err);
    }

    // 自动填写逻辑
    autoButton.onclick = function() {
        addRedrawButtons();
        let successCount = 0;
        let failCount = 0;

        console.log('==================');
        console.log('🚀 开始自动填写评估...');

        if (window.location.pathname.includes('/evaluateCourse')) {
            // 1. 选择所有5分选项
            const radios = document.querySelectorAll('input[type="radio"][value="5"]');
            radios.forEach(radio => {
                radio.checked = true;
                radio.dispatchEvent(new Event('change', { bubbles: true }));
            });
            console.log(`✓ 已选择 ${radios.length} 个5分选项`);

            // 2. 获取页面上的所有文本框并按顺序填写
            const textareas = getPageTextAreas();
            console.log(`📝 找到 ${textareas.length} 个文本框`);
            console.log(`📋 准备填写 ${evaluationTexts.course.length} 条评价`);

            evaluationTexts.course.forEach((source, index) => {
                const text = drawAnswer(source);
                if (index < textareas.length && text.trim()) {
                    const textarea = textareas[index];
                    console.log(`正在填写第 ${index + 1} 个文本框 (ID: ${textarea.id})...`);

                    if (fillTextArea(textarea, text)) {
                        console.log(`  ✓ 成功填写: "${text.substring(0, 20)}..."`);
                        successCount++;
                    } else {
                        console.log(`  ✗ 填写失败`);
                        failCount++;
                    }
                } else if (index >= textareas.length) {
                    console.log(`⚠️ 评价数量(${evaluationTexts.course.length})超过文本框数量(${textareas.length})`);
                }
            });

            // 3. 自动选择特定的单选题和多选题
            const specificRadio = document.querySelector('input[type="radio"][id="1462"]');
            if (specificRadio) {
                specificRadio.checked = true;
                specificRadio.dispatchEvent(new Event('change', { bubbles: true }));
                console.log('✓ 已选择特定单选题');
            }

            const checkboxIds = ['1469', '1471'];
            checkboxIds.forEach(id => {
                const cb = document.querySelector(`input[type="checkbox"][id="${id}"]`);
                if (cb) {
                    cb.checked = true;
                    cb.dispatchEvent(new Event('change', { bubbles: true }));
                    console.log(`✓ 已选择多选框: ${id}`);
                }
            });

            // 4. 智能选择单选题和多选题
            console.log('📋 开始处理单选题和多选题...');
            const extraSelected = selectRadiosAndCheckboxes(true);
            console.log(`✓ 额外选择了 ${extraSelected} 个选项`);

            console.log('==================');
            alert(`📝 课程评估填写完成！\n\n✅ 成功: ${successCount} 项\n❌ 失败: ${failCount} 项\n\n⚠️ 请手动填写验证码后提交\n\n${failCount > 0 ? '⚠️ 部分填写失败，请检查控制台或手动补充' : '🎉 全部填写成功！'}`);

        } else if (window.location.pathname.includes('/evaluateTeacher')) {
            // 1. 选择所有5分选项
            const radios = document.querySelectorAll('input[type="radio"][value="5"]');
            radios.forEach(radio => {
                radio.checked = true;
                radio.dispatchEvent(new Event('change', { bubbles: true }));
            });
            console.log(`✓ 已选择 ${radios.length} 个5分选项`);

            // 2. 获取页面上的所有文本框并按顺序填写
            const textareas = getPageTextAreas();
            console.log(`📝 找到 ${textareas.length} 个文本框`);
            console.log(`📋 准备填写 ${evaluationTexts.teacher.length} 条评价`);

            evaluationTexts.teacher.forEach((source, index) => {
                const text = drawAnswer(source);
                if (index < textareas.length && text.trim()) {
                    const textarea = textareas[index];
                    console.log(`正在填写第 ${index + 1} 个文本框 (ID: ${textarea.id})...`);

                    if (fillTextArea(textarea, text)) {
                        console.log(`  ✓ 成功填写: "${text.substring(0, 20)}..."`);
                        successCount++;
                    } else {
                        console.log(`  ✗ 填写失败`);
                        failCount++;
                    }
                } else if (index >= textareas.length) {
                    console.log(`⚠️ 评价数量(${evaluationTexts.teacher.length})超过文本框数量(${textareas.length})`);
                }
            });

            console.log('==================');
            alert(`👨‍🏫 教师评估填写完成！\n\n✅ 成功: ${successCount} 项\n❌ 失败: ${failCount} 项\n\n⚠️ 请手动填写验证码后提交\n\n${failCount > 0 ? '⚠️ 部分填写失败，请检查控制台或手动补充' : '🎉 全部填写成功！'}`);
        } else {
            return;
        }

        document.getElementById('adminValidateCode')?.focus();
    };

    addRedrawButtons();

    // 将新元素添加到页面
    document.body.appendChild(configButton);
    document.body.appendChild(configPanel);
    document.body.appendChild(autoButton);

    console.log('✅ UCAS自动评估脚本已加载');
    console.log('💡 提示: 脚本会按顺序自动填写页面上的所有文本框');
    console.log('⚠️ 注意: 验证码需要手动填写');
})();
