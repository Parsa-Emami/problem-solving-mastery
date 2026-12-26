import { engineeringTrack } from './engineering-state.mjs';
import { interviewExerciseRefs,principalExerciseRefs } from './data/curriculum-refs.mjs';
import { validDevopsDay } from './devops-state.mjs';
import { isSpecialization } from './specialization-state.mjs';
import { securityTrack,socialTrack,redReadinessTrack,reverseTrack,curriculumRoute,devopsTrack,interviewTrack,masteryTrack,principalTrack,views } from './curriculum-ui.mjs';
import { getExercise } from './model.mjs';

export function resolveCurriculumRoute(hash,previousView) {
  const {route,track} = curriculumRoute(hash);
  const id = route.startsWith('exercise/') ? route.slice(9) : '';
  let exerciseTrack;
  if (id && (engineeringTrack(track) || track === securityTrack || isSpecialization(track))) exerciseTrack = undefined;
  else if (id && track === devopsTrack) {
    if (validDevopsDay(id)) exerciseTrack = devopsTrack;
  } else if (id && track === interviewTrack) {
    if (interviewExerciseRefs.has(id)) exerciseTrack = interviewTrack;
  } else if (id && principalExerciseRefs.has(id)) exerciseTrack = principalTrack;
  else if (id && getExercise(id)) exerciseTrack = masteryTrack;
  const view = track==='academy' && (/^(europe|review|project)(\/|$)/.test(route)||route==='studies'||route==='transfer'||route.startsWith('transfer/')) ? 'practice'
    : (track==='q1'||track==='academy') && route.startsWith('course/') ? 'practice'
    : engineeringTrack(track) && /^(session|day)\//.test(route) ? 'practice'
    : track === securityTrack && route.startsWith('course/') ? 'practice'
    : isSpecialization(track) && route.startsWith('week/') ? 'practice'
    : track === devopsTrack && (route === 'network' || route.startsWith('network/')) ? 'roadmap'
    : route === 'calibration' || route.startsWith('exercise/') ? 'practice' : route === 'reviews' ? 'progress'
    : views.includes(route) ? route : route === 'main' && previousView || 'workspace';
  return {route,view,track:exerciseTrack ?? track,id,exerciseTrack};
}

export function createCurriculumRuntime(store,workbench,notify) {
  const loads = new Map();
  const ready = new Map();
  const specialization = (track,load) => async () => {
    const [{createSpecializationViews},{default:course}] = await Promise.all([import('./specialization-views.mjs'),load()]);
    return createSpecializationViews(track,course,store,workbench,notify);
  };
  const engineering = track => async () => {
    const { createEngineeringViews } = await import('./engineering-views.mjs');
    return createEngineeringViews(track,store);
  };
  const workshop=load=>async()=>{
    const [desk,materials]=await Promise.all([import('./workshops/desk.mjs'),load()]);
    return desk.createDesk(store,materials);
  };
  const loaders = {
    field:workshop(()=>import('./data/workshop/fieldwork.mjs')),
    start:workshop(()=>import('./data/europe/launch.mjs')),
    talk:workshop(()=>import('./data/europe/practice.mjs')),
    profile13:async () => {
      const [{createEuropeViews},{profile13}]=await Promise.all([
        import('./europe-views.mjs'),import('./data/workshop/profile.mjs'),
      ]);
      return createEuropeViews(store,null,{profile13});
    },
    seminars:async () => {
      const [{createEuropeViews},{seminars}]=await Promise.all([
        import('./europe-views.mjs'),import('./data/europe/seminars.mjs'),
      ]);
      return createEuropeViews(store,null,seminars);
    },
    writing:async () => {
      const [{createEuropeViews},writing]=await Promise.all([
        import('./europe-views.mjs'),import('./data/europe/writing.mjs'),
      ]);
      return createEuropeViews(store,writing);
    },
    europe:async () => {
      const {createEuropeViews}=await import('./europe-views.mjs');
      return createEuropeViews(store);
    },
    academy:async () => {
      const {createAcademyViews} = await import('./academy-views.mjs');
      return createAcademyViews(store);
    },
    q1:async () => {
      const {createQuarterViews} = await import('./quarter-views.mjs');
      return createQuarterViews(store);
    },
    node:engineering('node'),
    backend:engineering('backend'),
    [securityTrack]:async () => {
      const {createSecurityViews} = await import('./security-views.mjs');
      return createSecurityViews(store,notify);
    },
    [socialTrack]:specialization(socialTrack,() => import('./data/social/course.mjs')),
    [redReadinessTrack]:specialization(redReadinessTrack,() => import('./data/specializations/security.mjs')),
    [reverseTrack]:specialization(reverseTrack,() => import('./data/specializations/reverse.mjs')),
    [devopsTrack]:async () => {
      const {createDevopsViews} = await import('./devops-views.mjs');
      return createDevopsViews(store,workbench,notify);
    },
    [principalTrack]:async () => {
      const [{createPrincipalViews},{createPrincipalWorkbench},{exerciseById}] = await Promise.all([
        import('./principal-views.mjs'),import('./principal-workbench.mjs'),import('./data/principal/index.mjs'),
      ]);
      const principal = createPrincipalWorkbench(store,workbench,notify,id => workbench.openExercise(getExercise(id)));
      const views = createPrincipalViews(principal);
      return {draw:views.draw,open:id => principal.open(exerciseById.get(id))};
    },
    [interviewTrack]:async () => {
      const [{createInterviewViews},{byId}] = await Promise.all([
        import('./interview-views.mjs'),import('./data/interview/index.mjs'),
      ]);
      const views = createInterviewViews(store,workbench,notify);
      return {draw:views.draw,open:id => views.open(byId.get(id))};
    },
  };
  return {
    get:track => ready.get(track),
    load(track) {
      if (!loads.has(track)) {
        loads.set(track,loaders[track]().then(value => {
          ready.set(track,value);
          return value;
        }));
      }
      return loads.get(track);
    },
  };
}
