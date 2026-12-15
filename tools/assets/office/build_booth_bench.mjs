// The gray upholstered benches flanking the hashtag table at 0:47–0:48.
// Preserve the fitted 1.40 × .70 m footprint and the +Z seating direction.
import { prop, profile, span, rod } from './kit.mjs';

const bench = prop('booth_bench_grey');
const seatSection = [
  [-.350,.094], [.327,.094], [.347,.109], [.350,.378],
  [.346,.407], [.331,.429], [.305,.443], [.263,.449],
  [.130,.451], [-.060,.446], [-.158,.435], [-.178,.430],
  [-.190,.449], [-.226,.764], [-.245,.889], [-.257,.920],
  [-.278,.937], [-.303,.940], [-.328,.931], [-.343,.908], [-.350,.866],
];
// The cloth wraps from the bullnose down the face. Only the black kick
// beneath it is recessed. The return at the rear forms the pitched back.
bench.add('matte','#999a90',profile(seatSection,-.700,.700,.015,4),{crease:48});
bench.add('matte','#29292b',span([-.653,0,-.304],[.653,.100,.301],.008));
bench.add('matte','#74766f',rod([-.678,.436,-.160],[.678,.436,-.160],.0025,8));
await bench.save(process.argv[2] ?? 'public/assets/office/booth_bench_grey.glb',
  {size:[1.40,.94,.70]});
