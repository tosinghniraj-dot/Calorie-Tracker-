// ── Standard exercise chart: the starting master list, editable in the app ────
// "name | c (compound) or i (isolation) | reps low-high | unit if not reps | level: 1 beginner, 3 advanced, else basic". The first 5 of a day are its default picks.
const GYM_CHART={
  chest:{label:'Chest',icon:'🏋️',step:2.5,list:`Barbell bench press|c|6-12
Incline dumbbell press|c|8-12
Chest press machine|c|8-12||1
Cable fly|i|10-15
Push-ups|c|8-20||1
Dumbbell bench press|c|8-12||1
Incline barbell press|c|6-12
Decline bench press|c|8-12||3
Pec deck machine|i|10-15||1
Dumbbell fly|i|10-15
Chest dips|c|6-12||3
Dumbbell pullover|i|10-12||3`},
  back:{label:'Back',icon:'🚣',step:2.5,list:`Lat pulldown|c|8-12||1
Seated cable row|c|8-12||1
One-arm dumbbell row|c|8-12
Face pull|i|12-15
Back extension|i|10-15||1
Barbell row|c|6-12
Deadlift|c|4-6||3
Pull-ups|c|4-10||3
Assisted pull-ups|c|6-12||1
T-bar row|c|8-12||3
Chest-supported row|c|8-12||1
Straight-arm pulldown|i|10-15`},
  shoulders:{label:'Shoulders',icon:'🤸',step:2.5,list:`Dumbbell shoulder press|c|8-12||1
Lateral raise|i|10-15||1
Rear delt fly|i|12-15
Front raise|i|10-15||1
Dumbbell shrug|i|10-15
Barbell overhead press|c|6-12||3
Machine shoulder press|c|8-12||1
Arnold press|c|8-12||3
Cable lateral raise|i|12-15
Upright row|c|10-12||3
Reverse pec deck|i|12-15||1
Landmine press|c|8-12||3`},
  arms:{label:'Arms',icon:'💪',step:2.5,list:`Barbell curl|i|8-12
Triceps pushdown|i|10-15||1
Hammer curl|i|8-12||1
Overhead triceps extension|i|10-12||1
Preacher curl|i|8-12
Dumbbell curl|i|8-12||1
Close-grip bench press|c|6-12||3
Skull crusher|i|8-12||3
Cable curl|i|10-15||1
Concentration curl|i|10-12
Bench dips|c|8-15||3
Wrist curl|i|12-15`},
  legs:{label:'Legs',icon:'🦵',step:5,list:`Barbell squat|c|6-12
Leg press|c|8-12||1
Romanian deadlift|c|8-12
Leg curl|i|10-15||1
Standing calf raise|i|12-20
Leg extension|i|10-15||1
Walking lunges|c|10-12
Goblet squat|c|8-12||1
Bulgarian split squat|c|8-12||3
Hip thrust|c|8-12
Hack squat|c|8-12
Seated calf raise|i|12-20||1`},
  core:{label:'Core',icon:'🧘',step:2.5,list:`Plank|i|20-60|sec|1
Dead bug|i|8-12||1
Cable crunch|i|10-15
Hanging knee raise|i|8-15||3
Side plank|i|15-45|sec|1
Bird dog|i|8-12||1
Crunches|i|12-20||1
Leg raise|i|8-15
Russian twist|i|12-20
Pallof press|i|10-12
Ab wheel rollout|i|6-12||3
Mountain climbers|c|20-40|sec`},
  cardio:{label:'Cardio',icon:'🏃',step:0,list:`Treadmill walk|i|10-30|min|1
Stationary cycle|c|10-30|min|1
Cross trainer|c|10-30|min|1
Rowing machine|c|5-20|min
Treadmill run|c|5-30|min
Incline walk|c|10-30|min|1
Stair climber|c|5-20|min|3
Skipping|c|2-10|min|3
Outdoor walk|i|15-60|min|1
Swimming|c|10-30|min`},
};
