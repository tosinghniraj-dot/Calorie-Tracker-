// ── Standard exercise chart: the starting master list, editable in the app ────
// "name | c (compound) or i (isolation) | reps low-high | unit if not reps". The first 5 of a day are its default picks.
const GYM_CHART={
  chest:{label:'Chest',icon:'🏋️',step:2.5,list:`Barbell bench press|c|6-10
Incline dumbbell press|c|8-12
Chest press machine|c|8-12
Cable fly|i|10-15
Push-ups|c|8-20
Dumbbell bench press|c|8-12
Incline barbell press|c|6-10
Decline bench press|c|8-12
Pec deck machine|i|10-15
Dumbbell fly|i|10-15
Chest dips|c|6-12
Dumbbell pullover|i|10-12`},
  back:{label:'Back',icon:'🚣',step:2.5,list:`Lat pulldown|c|8-12
Seated cable row|c|8-12
One-arm dumbbell row|c|8-12
Face pull|i|12-15
Back extension|i|10-15
Barbell row|c|6-10
Deadlift|c|4-6
Pull-ups|c|4-10
Assisted pull-ups|c|6-12
T-bar row|c|8-12
Chest-supported row|c|8-12
Straight-arm pulldown|i|10-15`},
  shoulders:{label:'Shoulders',icon:'🤸',step:2.5,list:`Dumbbell shoulder press|c|8-12
Lateral raise|i|10-15
Rear delt fly|i|12-15
Front raise|i|10-15
Dumbbell shrug|i|10-15
Barbell overhead press|c|6-10
Machine shoulder press|c|8-12
Arnold press|c|8-12
Cable lateral raise|i|12-15
Upright row|c|10-12
Reverse pec deck|i|12-15
Landmine press|c|8-12`},
  arms:{label:'Arms',icon:'💪',step:2.5,list:`Barbell curl|i|8-12
Triceps pushdown|i|10-15
Hammer curl|i|8-12
Overhead triceps extension|i|10-12
Preacher curl|i|8-12
Dumbbell curl|i|8-12
Close-grip bench press|c|6-10
Skull crusher|i|8-12
Cable curl|i|10-15
Concentration curl|i|10-12
Bench dips|c|8-15
Wrist curl|i|12-15`},
  legs:{label:'Legs',icon:'🦵',step:5,list:`Barbell squat|c|6-10
Leg press|c|8-12
Romanian deadlift|c|8-12
Leg curl|i|10-15
Standing calf raise|i|12-20
Leg extension|i|10-15
Walking lunges|c|10-12
Goblet squat|c|8-12
Bulgarian split squat|c|8-12
Hip thrust|c|8-12
Hack squat|c|8-12
Seated calf raise|i|12-20`},
  core:{label:'Core',icon:'🧘',step:2.5,list:`Plank|i|20-60|sec
Dead bug|i|8-12
Cable crunch|i|10-15
Hanging knee raise|i|8-15
Side plank|i|15-45|sec
Bird dog|i|8-12
Crunches|i|12-20
Leg raise|i|8-15
Russian twist|i|12-20
Pallof press|i|10-12
Ab wheel rollout|i|6-12
Mountain climbers|c|20-40|sec`},
  cardio:{label:'Cardio',icon:'🏃',step:0,list:`Treadmill walk|i|10-30|min
Stationary cycle|c|10-30|min
Cross trainer|c|10-30|min
Rowing machine|c|5-20|min
Treadmill run|c|5-30|min
Incline walk|c|10-30|min
Stair climber|c|5-20|min
Skipping|c|2-10|min
Outdoor walk|i|15-60|min
Swimming|c|10-30|min`},
};
