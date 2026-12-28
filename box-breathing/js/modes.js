export const BREATHING_MODES = [
  {
    id: 'box-hold',
    name: 'Normal Box Breathing',
    tag: 'With Hold',
    visualType: 'box',
    description: 'Equal 4-part square rhythm: Inhale, Hold, Exhale, Hold.',
    steps: [
      { kind: 'inhale', title: 'Inhale', instruction: 'Breathe in slowly and fill your lungs', nostril: null, edge: 0 },
      { kind: 'hold', title: 'Hold', instruction: 'Rest softly with lungs full', nostril: null, edge: 1 },
      { kind: 'exhale', title: 'Exhale', instruction: 'Release breath smoothly and evenly', nostril: null, edge: 2 },
      { kind: 'hold', title: 'Hold', instruction: 'Pause gently in empty stillness', nostril: null, edge: 3 }
    ]
  },
  {
    id: 'box-no-hold',
    name: 'Box Breathing (No Hold)',
    tag: 'No Hold',
    visualType: 'box-two',
    description: 'Continuous rhythmic flow: Inhale and Exhale without retention.',
    steps: [
      { kind: 'inhale', title: 'Inhale', instruction: 'Breathe in calmly and steadily', nostril: null, edge: 0 },
      { kind: 'exhale', title: 'Exhale', instruction: 'Breathe out completely without rushing', nostril: null, edge: 1 }
    ]
  },
  {
    id: 'anulom-vilom',
    name: 'Anulom Vilom Kriya',
    tag: 'Alt. Nostril • No Hold',
    visualType: 'nostril',
    description: 'Alternate nostril breathing without breath retention to balance energy.',
    steps: [
      { kind: 'inhale', title: 'Inhale Left', instruction: 'Gently close right nostril with thumb; inhale left', nostril: 'left', edge: 0 },
      { kind: 'exhale', title: 'Exhale Right', instruction: 'Close left nostril with ring finger; exhale right', nostril: 'right', edge: 1 },
      { kind: 'inhale', title: 'Inhale Right', instruction: 'Keep left nostril closed; inhale through right', nostril: 'right', edge: 2 },
      { kind: 'exhale', title: 'Exhale Left', instruction: 'Close right nostril with thumb; exhale left', nostril: 'left', edge: 3 }
    ]
  },
  {
    id: 'nadi-shodhan',
    name: 'Nadi Shodhan Pranayam',
    tag: 'Alt. Nostril • With Hold',
    visualType: 'nostril',
    description: 'Alternate nostril breathing with gentle retention after inhale and exhale.',
    steps: [
      { kind: 'inhale', title: 'Inhale Left', instruction: 'Close right nostril with thumb; inhale smoothly left', nostril: 'left', edge: 0 },
      { kind: 'hold', holdPhase: 'full', holdAt: 'top', title: 'Hold (Full)', instruction: 'Gently close both nostrils; rest with lungs full', nostril: 'both-closed', edge: 1 },
      { kind: 'exhale', title: 'Exhale Right', instruction: 'Release right nostril; exhale calmly right', nostril: 'right', edge: 2 },
      { kind: 'hold', holdPhase: 'empty', holdAt: 'right', title: 'Hold (Empty)', instruction: 'Keep both nostrils closed; rest in empty stillness', nostril: 'both-closed', edge: 3 },
      { kind: 'inhale', title: 'Inhale Right', instruction: 'Keep left nostril closed; inhale smoothly right', nostril: 'right', edge: 4 },
      { kind: 'hold', holdPhase: 'full', holdAt: 'top', title: 'Hold (Full)', instruction: 'Gently close both nostrils; rest with lungs full', nostril: 'both-closed', edge: 5 },
      { kind: 'exhale', title: 'Exhale Left', instruction: 'Close right nostril; exhale calmly through left', nostril: 'left', edge: 6 },
      { kind: 'hold', holdPhase: 'empty', holdAt: 'left', title: 'Hold (Empty)', instruction: 'Keep both nostrils closed; rest in empty stillness', nostril: 'both-closed', edge: 7 }
    ]
  }
];
