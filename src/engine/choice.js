// ============================================================================
// 【核对模块·选择型】choice.js —— 多组选择题的通用判分器 + 自检工具
// ============================================================================
// 模块角色：核对（Choice Scoring）
// 职责：给"听一个声音 → 在若干组选项里各选一个"的题型提供统一判分：
//   · 每组选项按权重计分，组内严格相等才算对；
//   · 输出标准化的 dimensions，供通用作答界面、通用总结页直接渲染；
//   · 附带 runChoiceSelfTest()，让每个选择型模块都能自证"满分=100、答错会扣分"。
// 链路位置：出题 → 播放 → 作答 → 核对(本模块) → 错因 → 下一题
// 依赖：无。纯逻辑，不依赖 React / DOM。
// 被谁调用：engine/modules/*.js 的 score()；
//           scripts/selftest.mjs 通过各模块的 selfTest() 间接调用。
// 主要导出：scoreChoice()        多组选择题判分
//           optionLabel()        取选项显示名
//           runChoiceSelfTest()  通用自检
//
// 选项组（group）约定：
//   {
//     key: 'quality',            // 答案对象里的字段名
//     label: '性质',             // 界面显示的分组名
//     weight: 100,               // 该组满分；多组时建议总和为 100
//     options: [{ value, label }],
//     correct: (question) => value, // 从题目推出这一组的正确值
//   }
// 作答（answer）约定：{ [group.key]: value }
// ============================================================================

/**
 * 【显示】取某个选项值的界面文字；值缺失时返回「（未选）」。
 * @param {{options: Array<{value:*, label:string}>}} group
 * @param {*} value
 * @returns {string}
 */
export function optionLabel(group, value) {
  if (value === undefined || value === null) return '（未选）'
  const found = (group.options || []).find((o) => o.value === value)
  return found ? found.label : String(value)
}

/**
 * 【核对】多组选择题判分。
 *
 * 每组：答对得该组满分，答错得 0；总分按"已得 / 总权重"归一到 0~100。
 * 因此单组题的满分就是 100，多组题按权重分配。
 *
 * @param {Array<object>} groups 选项组定义（见文件头）
 * @param {object} question 标准题目（含 correct() 需要的数据）
 * @param {object} answer   玩家作答 { [key]: value }
 * @returns {{
 *   total: number,
 *   rawScore: number,
 *   maxScore: number,
 *   dimensions: Array<{
 *     key:string, label:string, max:number, got:number, correct:boolean,
 *     answerValue:*, correctValue:*, answerLabel:string, correctLabel:string
 *   }>
 * }}
 */
export function scoreChoice(groups, question, answer) {
  const ans = answer || {}
  let rawScore = 0
  let maxScore = 0

  const dimensions = groups.map((g) => {
    const weight = g.weight ?? 0
    maxScore += weight
    const correctValue = g.correct(question)
    const answerValue = ans[g.key]
    const correct = answerValue === correctValue
    const got = correct ? weight : 0
    rawScore += got
    return {
      key: g.key,
      label: g.label,
      max: weight,
      got,
      correct,
      answerValue,
      correctValue,
      answerLabel: optionLabel(g, answerValue),
      correctLabel: optionLabel(g, correctValue),
    }
  })

  const total = maxScore === 0 ? 0 : Math.round((rawScore / maxScore) * 100)
  return { total, rawScore, maxScore, dimensions }
}

/**
 * 【自检】对一个"选择型模块"跑不变量检查。
 *
 * 每个模块（至少）要实现：
 *   createQuestion()         出题
 *   score(question, answer)  判分
 *   spec.groups(question)    选项组定义
 *
 * 检查项：
 *   · 每道题有 id、至少一组选项、每组至少 2 个选项；
 *   · 每组的正确答案必须出现在该组选项里；
 *   · 全对答案 = 100 分；
 *   · 故意答错第一组时，总分 < 100；
 *   · spec.answerText() 若存在，必须返回非空字符串。
 *
 * @param {{createQuestion:Function, score:Function, spec:object}} mod
 * @param {number} [rounds=300]
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
export function runChoiceSelfTest(mod, rounds = 300) {
  const issues = []
  const push = (msg) => {
    if (issues.length < 10) issues.push(msg)
  }

  for (let i = 0; i < rounds; i++) {
    let q
    try {
      q = mod.createQuestion()
    } catch (e) {
      push(`createQuestion 抛错：${e.message}`)
      continue
    }
    if (!q || !q.id) push('题目缺少 id')

    let groups
    try {
      groups = mod.spec.groups(q)
    } catch (e) {
      push(`spec.groups 抛错：${e.message}`)
      continue
    }
    if (!Array.isArray(groups) || groups.length === 0) {
      push('题目没有任何选项组')
      continue
    }

    const perfect = {}
    for (const g of groups) {
      if (!g.key) push('选项组缺少 key')
      if (!Array.isArray(g.options) || g.options.length < 2) {
        push(`选项组选项过少：${g.key}`)
      }
      const correctValue = g.correct(q)
      if (!g.options.some((o) => o.value === correctValue)) {
        push(`正确值不在选项中：${g.key}=${correctValue}`)
      }
      perfect[g.key] = correctValue
    }

    const perfectScore = mod.score(q, perfect)
    if (!perfectScore || perfectScore.total !== 100) {
      push(`全对不是 100 分（得到 ${perfectScore && perfectScore.total}）`)
    }

    // 故意答错第一组，确认不会被判满分。
    const g0 = groups[0]
    const alt = g0.options.find((o) => o.value !== g0.correct(q))
    if (alt) {
      const wrongAnswer = { ...perfect, [g0.key]: alt.value }
      const wrongScore = mod.score(q, wrongAnswer)
      if (wrongScore.total >= 100) push('答错第一组仍得满分')
    }

    if (typeof mod.spec.answerText === 'function') {
      const text = mod.spec.answerText(q)
      if (typeof text !== 'string' || !text) push('answerText 返回空')
    }
  }

  return { ok: issues.length === 0, rounds, issues }
}
