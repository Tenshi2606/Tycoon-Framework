// Achievements: logros. Se siguen todos a la vez, al contrario que los objetivos, y sirven para toda la partida.
// Un logro nuevo es una entrada en "achievements", con los mismos campos que un objetivo (ver objectives.js).
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('achievements', TF.goalFields, 'none');
  TF.module(Object.assign(TF.goals('achievements', Infinity), { id: 'Achievements' }));
})();
