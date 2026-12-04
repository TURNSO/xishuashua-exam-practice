// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
export function normalizeStudyScope(state) {
  const ids=new Set(state.banks.map(b=>b.id));
  if(!ids.has(state.studyBankId))state.studyBankId=state.banks[0]?.id||null;
  state.studyMixIds=[...new Set((Array.isArray(state.studyMixIds)?state.studyMixIds:[]).filter(id=>ids.has(id)))];
  state.studyMixEnabled=state.studyMixEnabled===true&&state.studyMixIds.length>=2;
}
export function studyBankIds(state) {
  normalizeStudyScope(state);
  return state.studyMixEnabled?state.studyMixIds:state.studyBankId?[state.studyBankId]:[];
}
export function questionsInScope(questions,state) {
  const ids=new Set(studyBankIds(state));
  return questions.filter(q=>ids.has(q.bankId));
}
