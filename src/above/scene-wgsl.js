// Source: scene.js. Rebuild with npm run shader.
export const scene = `fn mod_float_float( x: f32, y: f32 ) -> f32 {

	return x - y * floor( x / y );

}

fn sat( v: f32 ) -> f32 {

	return clamp( v, 0., 1. );

}

fn line( p: vec2f, a: vec2f, b: vec2f ) -> f32 {

	let d: vec2f = b - a;

	return length( ( p - a ) - ( d * sat( dot( p - a, d ) / dot( d, d ) ) ) );

}

// Smooth union of channel distances over a finite junction length.

fn confluence( a: f32, b: f32, span: f32 ) -> f32 {

	let weight: f32 = sat( .5 + ( ( .5 * ( b - a ) ) / span ) );

	return mix( b, a, weight ) - ( ( span * weight ) * ( 1. - weight ) );

}

fn mole( p: vec2f ) -> f32 {

	return min( line( p, vec2f( -636., -338. ), vec2f( -418., -186. ) ), line( p, vec2f( -418., -186. ), vec2f( -332., -196. ) ) );

}

// Tributaries taper from their junction and drain a strip on either side.

fn drain( q: vec2f, reach: f32, curl: f32 ) -> f32 {

	let along: f32 = q.x;
	let crossbank: f32 = ( q.y - ( 24. * sin( ( .019 * along ) + curl ) ) ) - ( .31 * along );
	let lateral: f32 = abs( crossbank );
	let limit: f32 = smoothstep( .57 * reach, reach, along ) + smoothstep( 0., 36., -along );
	let offshoot: f32 = abs( abs( crossbank + ( 13. * sin( .036 * along ) ) ) - ( .61 * ( along - ( .26 * reach ) ) ) );
	let vein: f32 = abs( offshoot - abs( 23. * sin( ( .031 * crossbank ) + ( .024 * along ) ) ) );

	return max( 1.86 - ( lateral * .062 ), max( 1.11 - ( offshoot * .105 ), .87 - ( vein * .18 ) ) ) - ( 1.91 * limit );

}

// Deform the channel and all its deposits in one local coordinate system.
// The upper reach pinches in toward the neck while the downstream leg
// swings out into a broader pool.

fn bendFrame( q: vec2f ) -> vec2f {

	let inner: f32 = exp( -abs( q.x + 467. ) * .0037 );
	let shear: f32 = ( 58. * sin( ( q.x * .0046 ) + .55 ) ) + ( .055 * q.x );
	let flare: f32 = ( 1.08 + ( .39 * inner ) ) - ( .1 * sin( q.x * .006 ) );

	return vec2f( ( q.x + ( .34 * q.y ) ) - ( 83. * sin( .006 * q.y ) ), ( ( q.y * flare ) + shear ) - 71. );

}

fn saltPans( q: vec2f, n: vec4f ) -> vec2f {

	// Linked fault depressions and an interrupted ridge across the playa.

	let fault: vec2f = q + vec2f( ( 128. * n.y ) + ( 36. * n.w ), 86. * n.z );
	let core: f32 = ( line( fault, vec2f( -188., -231. ), vec2f( 24., 38. ) ) - 175. ) + ( 88. * n.x );
	let spur: vec2f = fault + vec2f( ( 52. * sin( fault.y * .014 ) ) + ( 119. * n.w ), 42. * n.x );
	var throat: f32 = ( ( line( spur, vec2f( 6., 0. ), vec2f( 106., 286. ) ) - 33. ) - ( 84. * n.y ) ) + ( 26. * n.x );
	let northPan: f32 = ( length( ( fault - vec2f( 206., 313. ) ) * vec2f( .75, 1.43 ) ) - 99. ) - ( 92. * n.z );
	let ravine: f32 = ( line( spur, vec2f( 152., 242. ), vec2f( 43., 481. ) ) - 17. ) + ( 61. * n.y );
	throat = min( throat, min( northPan, ravine ) );
	let lagoon: f32 = ( line( fault, vec2f( -264., -218. ), vec2f( -378., -119. ) ) - 25. ) + ( 47. * n.z );
	let ridge: f32 = line( fault, vec2f( -97., -32. ), vec2f( -96., 127. ) ) - 42.;
	let islet: f32 = ( line( fault, vec2f( -199., -156. ), vec2f( -141., -37. ) ) - 16. ) - ( 34. * n.w );
	let basin: f32 = max( min( core, min( throat, lagoon ) ), -min( ridge, islet ) );
	let pan: f32 = ( line( fault, vec2f( 439., 96. ), vec2f( 561., 239. ) ) - 107. ) - ( 83. * n.w );
	let rimBar: f32 = ( line( fault, vec2f( 389., 185. ), vec2f( 472., 242. ) ) - 24. ) - ( 23. * n.w );
	let tongue: f32 = ( line( fault, vec2f( 518., 154. ), vec2f( 621., -18. ) ) - 25. ) - ( 31. * n.x );
	let panEdge: f32 = max( confluence( pan, tongue, 72. ), -rimBar );

	return vec2f( basin, panEdge );

}

fn bed( p: vec2f, place: f32, n: vec4f, f: vec4f ) -> f32 {

	let region: vec4f = noiseAt( ( p / 12417. ) + vec2f( .127 * place, .367 ) );
	let farField: f32 = smoothstep( 530., 2650., length( p ) );
	var q: vec2f = ( ( p + ( 67. * n.xy ) ) + ( 5. * f.xy ) ) + ( ( farField * region.xy ) * 1240. );
	var x: f32 = q.x;
	var y: f32 = q.y;

	if ( place < .5 ) {

		let r: f32 = length( ( q - vec2f( -190., -550. ) ) * vec2f( .73, 1. ) );
		let spit: f32 = ( ( abs( r - 570. ) - clamp( 52. - ( .09 * x ), 7., 122. ) ) + ( max( 0., x - 465. ) * .75 ) ) + ( max( 0., -y - 290. ) * .76 );
		let cape: vec4f = noiseAt( p / 8731. );
		var head: f32 = min( ( y + 175. ) - ( .37 * ( x + 540. ) ), length( q + vec2f( 1760., 1450. ) ) - 1070. );
		head = ( max( head, ( x + 528. ) - ( .22 * ( y + 175. ) ) ) + ( 126. * n.z ) ) + ( 37. * f.z );
		head += smoothstep( 740., 2250., length( q ) ) * ( ( 1150. * cape.w ) + ( 730. * cape.x ) );
		let tongue: f32 = sin( ( ( ( .028 * r ) + ( .008 * x ) ) + ( 2.6 * n.y ) ) + ( .6 * f.z ) );
		let bars: f32 = ( tongue * smoothstep( 8., 94., spit ) ) * ( .92 + ( 1.6 * n.w ) );
		let end: vec2f = q - vec2f( 367., -253. );
		let curl: f32 = length( end * vec2f( .89, 1.07 ) );
		let arc: f32 = ( abs( ( curl - 94. ) + ( 22. * n.z ) ) - 17. ) + ( 9. * f.y );
		let hook: f32 = arc + max( 0., ( -end.x - ( .32 * end.y ) ) - 25. );
		let ledge: f32 = line( q + vec2f( 0., 54. * sin( x * .012 ) ), vec2f( 397., -369. ), vec2f( 120., -539. ) );
		let shelf: vec2f = q + vec2f( 58. * n.z, ( 79. * sin( ( x * .011 ) + .65 ) ) + ( 87. * n.x ) );
		let floodBar: f32 = line( shelf, vec2f( 513., -223. ), vec2f( 843., -125. ) );
		var shoal: f32 = min( ( ledge * .034 ) + .73, ( floodBar * .032 ) + 1.23 ) + ( 2.4 * n.w );
		let gut: f32 = abs( ( ( y + 274. ) + ( .24 * ( x - 265. ) ) ) + ( 48. * n.y ) );
		shoal += 2.6 * exp( -gut * .024 );
		let beach: f32 = min( confluence( ( spit * .036 ) + ( bars * 2.35 ), hook * .064, .74 ), shoal ) + ( .72 * f.y );
		let cut: f32 = abs( ( ( y + 299. ) + ( .24 * ( x - 265. ) ) ) + ( 48. * n.y ) );
		let scour: f32 = ( ( 3.65 * exp( -cut * .029 ) ) * smoothstep( 68., 262., x ) ) * ( 1. - smoothstep( 372., 465., x ) );

		return min( min( beach + scour, head * .113 ), .52 * ( ( mole( p ) - 9. ) + ( 3. * f.z ) ) );

	}

	if ( place < 1.5 ) {

		let stem: f32 = ( ( x + ( 92. * sin( .009 * y ) ) ) + ( 93. * n.z ) ) + ( ( farField * 448. ) * region.w );
		let creek: f32 = abs( stem );
		let channels: vec2f = ( q + vec2f( 128. * n.w, 168. * n.y ) ) + ( 18. * f.xz );
		let west: f32 = drain( vec2f( -channels.x + 32., channels.y + 84. ), 856., .7 );
		let east: f32 = drain( vec2f( channels.x + 32., channels.y + 124. ), 745., 2.8 );
		let high: f32 = drain( vec2f( -channels.x - 38., channels.y - 175. ), 620., 1.4 );
		let side: f32 = drain( vec2f( channels.x + 102., channels.y - 248. ), 829., -2. );
		let bank: f32 = max( max( east, west ), max( high, side ) );
		let tidalEdge: f32 = ( ( ( ( y + 168. ) + ( .14 * x ) ) + ( 236. * n.z ) ) + ( 26. * f.y ) ) + ( 52. * sin( x * .005 ) );
		let inlet: f32 = abs( ( ( x - 492. ) + ( .85 * y ) ) + ( 232. * n.y ) );
		let tidal: f32 = max( -.44, max( bank, max( 3.1 - ( creek * .071 ), 1.94 - ( inlet * .047 ) ) ) );
		let edge: f32 = ( ( tidal - .64 ) + ( .54 * n.w ) ) - ( .014 * min( tidalEdge, 0. ) );
		let bench: f32 = 1. - smoothstep( .0, .48, abs( edge + .17 ) );

		// Shallow salt pannes occupy the low parts of the interfluves.

		let hollow: vec4f = noiseAt( ( ( q + ( 57. * n.zw ) ) + ( 8. * f.xy ) ) / vec2f( 389., 261. ) );
		let pond: f32 = smoothstep( .21, .46, ( hollow.x + ( .41 * hollow.w ) ) + ( .62 * n.z ) );
		let levee: f32 = exp( -abs( edge + .47 ) * 6. ) * .29;
		let interior: f32 = smoothstep( .38, .93, -edge );

		return ( ( edge + ( bench * ( ( .19 * f.w ) + ( .104 * sin( ( edge * 19. ) + ( n.y * 6. ) ) ) ) ) ) - levee ) + ( interior * ( ( 1.42 * pond ) + ( .47 * hollow.y ) ) );

	}

	if ( place < 2.5 ) {

		// A widening gravel fan. Offset the individual threads independently
		// so they rejoin downstream, leaving tapered mid-channel islands.

		let fan: f32 = smoothstep( -520., 615., -y );
		let axis: f32 = ( ( x + ( .35 * y ) ) + ( 106. * n.y ) ) + ( 68. * sin( y * .006 ) );
		let upstream: f32 = smoothstep( 85., 475., y );
		let width: f32 = ( 118. + ( fan * 512. ) ) + ( upstream * ( 216. + ( 65. * n.w ) ) );
		let u: f32 = axis / width;
		let trunk: f32 = abs( axis - ( 68. * sin( ( .012 * y ) + ( 2. * n.y ) ) ) );
		let a: f32 = abs( ( u + ( .59 * sin( ( .008 * y ) + ( 3. * n.x ) ) ) ) + ( .29 * n.w ) );
		let b: f32 = abs( ( u - ( .73 * sin( ( .005 * y ) - 1.6 ) ) ) + ( .41 * n.z ) );
		let c: f32 = abs( ( u + ( .91 * sin( ( .004 * y ) + .26 ) ) ) + ( .33 * n.x ) );
		let threads: f32 = max( 2.6 - ( a * 12. ), max( 2.1 - ( b * 11. ), 1.43 - ( c * 9. ) ) );
		let bars: f32 = abs( sin( ( ( ( axis * .027 ) + ( 2.7 * n.z ) ) + ( 1.3 * f.w ) ) + ( .003 * y ) ) );
		let flood: f32 = ( 1.48 - ( abs( u ) * 1.6 ) ) - ( 1.63 * bars );
		let shelf: f32 = -.012 * min( ( ( y + 288. ) + ( 250. * n.z ) ) + ( 36. * f.w ), 0. );

		// A former braid belt runs past the active fan. Its isolated pools
		// are deepest where a falling side thread crosses the old bed.

		let belt: f32 = abs( ( ( ( x + ( .67 * y ) ) + 288. ) + ( 162. * n.y ) ) + ( 57. * sin( ( .011 * y ) + ( 2. * n.x ) ) ) );
		let floodway: f32 = abs( ( ( ( x - ( .52 * y ) ) - 306. ) + ( 251. * n.z ) ) + ( 61. * sin( .008 * y ) ) );
		let bypass: f32 = max( ( 1.12 - ( .046 * belt ) ) + ( 1.09 * n.w ), ( 1.52 - ( .031 * floodway ) ) + ( 1.4 * n.y ) );
		let mainBed: f32 = max( max( 2.56 - ( .033 * trunk ), threads ), flood );
		let depth: f32 = ( ( max( -1.1, max( mainBed, bypass ) ) + shelf ) - .53 ) + ( .78 * n.w );

		// Unroof smaller parallel rills on the flanks of the braid bars.

		let gravel: vec2f = vec2f( axis / ( 1. + fan ), y );
		let scar: vec4f = noiseAt( ( gravel + ( 8. * f.xz ) ) / vec2f( 102., 537. ) );
		let chute: f32 = 1. - smoothstep( .012, .097, abs( scar.x + ( .23 * scar.z ) ) );
		let shoal: f32 = ( 1. - smoothstep( .31, 1.52, abs( depth ) ) ) * smoothstep( 32., 121., floodway );

		return depth + ( shoal * ( ( .48 * chute ) - ( .84 * scar.y ) ) );

	}

	if ( place < 3.5 ) {

		q = bendFrame( q );
		x = q.x;
		y = q.y;
		let r: f32 = length( q * vec2f( .76, 1. ) );
		let elbow: f32 = ( abs( y ) - 365. ) - ( ( farField * 235. ) * sin( ( x * .004 ) + ( .6 * n.x ) ) );
		let turn: f32 = smoothstep( -378., -113., x );
		let crossStream: f32 = mix( elbow, r - 430., turn );
		var river: f32 = abs( crossStream );
		river *= ( ( 1. + ( .53 * n.x ) ) + ( .095 * f.z ) ) + ( .19 * sin( ( .009 * x ) + ( .004 * y ) ) );

		// Successive inner banks migrate east and rotate as the neck closes.

		let slip: vec2f = ( q + vec2f( 247. + ( .23 * y ), 28. - ( .13 * x ) ) ) + ( n.zy * 55. );
		let ring: f32 = length( slip * vec2f( .59, 1. ) );
		let oldBend: f32 = length( ( slip + vec2f( 75., -.24 * x ) ) * vec2f( .51, 1.19 ) );
		let migration: f32 = mix( oldBend, ring, smoothstep( 83., 412., ring ) );
		var spacing: f32 = ( ( ( ( .083 * migration ) + ( ( .000073 * migration ) * migration ) ) + ( .008 * y ) ) + ( .51 * f.w ) ) + ( 2. * n.w );
		spacing += ( 1.55 * sin( ( .018 * y ) + ( .006 * x ) ) ) + ( 1.2 * n.x );
		let scroll: f32 = ( sin( spacing ) * smoothstep( 68., 201., ring ) ) * ( 1. - smoothstep( 323., 443., r ) );
		let swale: f32 = ( sin( ( .53 * spacing ) + ( 2.7 * n.w ) ) * smoothstep( -425., 92., x ) ) * ( 1. - smoothstep( 324., 411., r ) );
		let cut: vec2f = ( q + vec2f( 96. * n.z, 106. * n.y ) ) + ( 14. * f.xy );
		let meander: vec2f = ( cut + vec2f( 355., 17. ) ) + vec2f( 37. * n.w, 56. * n.z );
		let arc: f32 = length( ( meander + vec2f( -.37 * meander.y, 0. ) ) * vec2f( .72, 1.08 ) );
		let gap: f32 = max( 0., ( cut.y - 12. ) + ( .66 * ( cut.x + 330. ) ) );
		let western: f32 = abs( arc - 166. ) + gap;
		let eastern: f32 = abs( length( ( cut + vec2f( 258., -28. ) ) * vec2f( .89, 1.1 ) ) - 139. );
		let sill: f32 = max( 0., ( -cut.x - 264. ) + ( 55. * n.y ) );
		var lake: f32 = confluence( ( western + 11. ) + ( 45. * n.w ), ( ( eastern + sill ) + 9. ) + ( 39. * n.x ), 32. );
		let pool: f32 = line( cut, vec2f( -117., -172. ), vec2f( 53., -155. ) );
		lake = confluence( lake, ( pool + 14. ) + ( 22. * n.z ), 18. );
		let inner: f32 = smoothstep( -225., 170., x ) * ( 1. - smoothstep( 362., 405., r ) );
		let bar: f32 = inner * ( ( ( .55 + ( 1.6 * n.y ) ) + ( .6 * f.z ) ) + ( .69 * sin( ( .038 * r ) + ( .009 * y ) ) ) );
		let shelf: f32 = smoothstep( 5., 62., -crossStream ) * smoothstep( -.19, .25, ( n.z + ( .36 * f.y ) ) + .09 );

		// Shallow migrating ridges cut by deeper return channels. Keep
		// this relief inside the active bend, away from abandoned pools.

		let inside: f32 = smoothstep( 8., 39., -crossStream ) * ( 1. - smoothstep( 66., 115., -crossStream ) );
		let dune: f32 = ( ( ( ( .257 * crossStream ) + ( .056 * x ) ) + ( .011 * y ) ) + ( 3.1 * n.w ) ) + ( 1.6 * f.y );
		let scallop: f32 = smoothstep( -.11, .38, sin( ( ( .023 * x ) + ( .017 * y ) ) + ( 4. * n.x ) ) + ( .43 * f.w ) );
		let relief: f32 = inside * ( ( ( ( .42 * sin( dune ) ) * scallop ) - ( .81 * ( 1. - scallop ) ) ) + ( .36 * f.z ) );
		let depth: f32 = ( ( ( 6. - ( .086 * river ) ) + bar ) * ( 1. - ( .78 * shelf ) ) ) - relief;

		return max( max( depth, 1.68 - ( lake * .073 ) ), ( ( -.92 + ( .61 * scroll ) ) + ( .33 * swale ) ) + ( .96 * n.z ) );

	}

	let pans: vec2f = saltPans( q, n );
	let fault: vec2f = q + vec2f( ( 128. * n.y ) + ( 36. * n.w ), 86. * n.z );
	var pool: f32 = min( pans.x, pans.y );
	pool = min( pool, 530. - ( farField * ( ( ( 1450. * region.z ) + ( 420. * n.w ) ) + ( 660. * region.x ) ) ) );
	let playa: f32 = ( ( -.035 * pool ) + ( 2.6 * n.z ) ) + ( .42 * f.z );
	let runnel: vec4f = noiseAt( ( ( fault + ( 41. * n.xy ) ) + ( f.zw * 5. ) ) / vec2f( 93., 411. ) );
	let incision: f32 = 1. - smoothstep( .0, .051, abs( runnel.y + ( .24 * runnel.z ) ) );

	return playa + ( ( .39 * incision ) * ( 1. - smoothstep( .1, 2.1, abs( playa ) ) ) );

}

// Approximate the boundary of each drying polygon by the distance gap
// between its nearest and second nearest nucleation sites.

fn saltCracks( p: vec2f, width: f32 ) -> f32 {

	let cell: vec2f = floor( p );
	let local: vec2f = fract( p );
	var nearD: f32 = 8.;
	var nextD: f32 = 8.;

	for ( var j: i32 = -1; j <= 1; j = j + 1 ) {

		for ( var i: i32 = -1; i <= 1; i = i + 1 ) {

			let neighbour: vec2f = vec2f( f32( i ), f32( j ) );
			let seed: vec2f = noiseAt( ( cell + neighbour ) * .197 ).xy;
			let v: vec2f = ( ( neighbour + vec2f( .5 ) ) + clamp( 1.63 * seed, vec2f( -.45 ), vec2f( .45 ) ) ) - local;
			let d: f32 = dot( v, v );
			nextD = min( nextD, max( d, nearD ) );
			nearD = min( nearD, d );

		}

	}

	return 1. - smoothstep( .0, width, sqrt( nextD ) - sqrt( nearD ) );

}

// A translating planing hull, divergent wave trains and fading prop wash.

fn wake( q: vec2f, detail: f32 ) -> f32 {

	let age: f32 = max( 0., -q.x );
	let beam: f32 = abs( q.y );
	let train: f32 = abs( ( beam - ( .31 * age ) ) + ( ( .016 * age ) * detail ) );
	let span: f32 = 1. + ( .027 * age );
	let tail: f32 = ( 1. - smoothstep( 4., 170., age ) ) * smoothstep( -2., 4., -q.x );
	let bow: f32 = 1. - smoothstep( .72, 1.42, length( q * vec2f( .31, 1. ) ) );
	let froth: f32 = exp( -beam / ( 1. + ( .035 * age ) ) ) * ( .8 + detail );
	let ribbon: f32 = exp( ( -train * 1.65 ) / span ) * ( .46 + ( .22 * cos( ( ( .54 * age ) - ( 2.7 * beam ) ) + detail ) ) );
	let inner: f32 = exp( -abs( beam - ( .19 * age ) ) / span ) * ( .19 + ( .13 * detail ) );

	return bow + ( tail * ( ( froth + ribbon ) + inner ) );

}

// Warp a periodic crown field with the same displacement on both passes.

fn stand( p: vec2f, terrain: vec4f ) -> vec4f {

	return crownAt( ( p + ( 31. * terrain.zw ) ) / 192. );

}

fn woodland( site: f32, rise: f32, n: vec4f, shrub: vec4f ) -> f32 {

	let wooded: f32 = 1. - smoothstep( 3., 4., site );
	let dry: f32 = smoothstep( .55, 1.52, rise );
	let opening: f32 = smoothstep( -.21, .19, ( shrub.y + n.w ) + ( .32 * n.z ) );

	return ( ( dry * opening ) * wooded ) * ( 1. - smoothstep( .0, .8, 1. - abs( site - 1. ) ) );

}

// Tussocks break up the contact line at metre scale. The same patches
// affect the skyline, the rush canopy and the water in their lee.

fn tussocks( p: vec2f, f: vec4f ) -> f32 {

	let tuft: vec4f = crownAt( ( p + ( 2.7 * f.xy ) ) / vec2f( 48., 71. ) );

	return smoothstep( .08, .72, tuft.x ) * smoothstep( -.28, .25, f.z + ( .24 * tuft.w ) );

}

// Angular height and radiance of one depth layer. Reuse its horizon
// below the waterline for the reflected ray.

fn skyline( origin: vec2f, bearing: vec2f, reach: f32, place: f32 ) -> vec4f {

	let shore: vec2f = origin + ( bearing * reach );
	let coarse: vec4f = noiseAt( ( shore / 2540. ) + ( noiseAt( shore / 9256. ).xy * .39 ) );
	let scrub: vec4f = noiseAt( shore / 174. );
	let ground: f32 = -bed( shore, place, coarse, scrub );
	let exposed: f32 = smoothstep( .02, .85, ground );
	let salt: f32 = smoothstep( 3., 4., place );
	let forest: f32 = smoothstep( .45, 1.52, ground ) * ( 1. - salt );
	let top: vec4f = noiseAt( shore / 29. );
	let marsh: f32 = 1. - smoothstep( .15, .83, abs( place - 1. ) );
	let tree: vec4f = stand( shore, coarse );
	let grove: f32 = woodland( place, ground, coarse, scrub );
	let crowns: f32 = ( ( ( 1. - marsh ) * grove ) * smoothstep( .7, 1.82, ground ) ) * ( ( 1.3 + ( 8.8 * tree.x ) ) + ( 1.6 * top.w ) );
	let trees: f32 = ( forest * ( ( .84 + ( .7 * top.y ) ) + crowns ) ) * ( 1. - ( .56 * marsh ) );
	let rushes: f32 = marsh * tussocks( shore, scrub );
	let bluff: f32 = min( ground * ( 1. - ( .43 * salt ) ), 6. + ( coarse.y * 6. ) ) * ( 1. - ( .61 * marsh ) );
	var height: f32 = ( exposed * ( 1. - ( .31 * salt ) ) ) * ( ( ( ( max( 0., bluff ) + trees ) + .46 ) + ( .63 * top.y ) ) + ( smoothstep( 260., 661., reach ) * ( ( 5. + ( 15. * coarse.w ) ) + ( 7. * scrub.y ) ) ) );
	height += ( rushes * .83 ) * smoothstep( -.14, .11, ground );
	var bank: vec3f = mix( vec3f( .382, .354, .268 ), vec3f( .118, .204, .149 ), forest );
	bank = mix( bank, vec3f( .73, .65, .53 ), salt );
	let rush: vec3f = mix( vec3f( .156, .24, .122 ), vec3f( .462, .408, .233 ), sat( ( ( .38 + coarse.z ) + scrub.x ) + ( .32 * top.w ) ) );
	bank = mix( bank, rush, forest * marsh );
	bank *= mix( 1., .6 + ( .67 * tree.w ), grove );
	bank *= ( .94 + ( .37 * scrub.x ) ) + ( .37 * top.w );

	if ( place < .5 ) {

		let wall: f32 = 1. - smoothstep( 7., 10., mole( shore ) );
		height = mix( height, 2.4 + ( .68 * top.w ), wall );
		bank = mix( bank, vec3f( .376, .355, .318 ) + ( .22 * top.w ), wall );

	}

	return vec4f( mix( bank, vec3f( .71, .79, .832 ), 1. - exp( -reach * .00145 ) ), height );

}

// Dense near the camera, with increasing sample spacing out to 1.2 km.

fn bankRange( row: f32 ) -> f32 {

	return 5. + ( row * ( .88 + ( ( .0105 * row ) * row ) ) );

}

fn bankSample( uv: vec2f, origin: vec2f, place: f32 ) -> vec4f {

	let angle: f32 = ( uv.x - .5 ) * 3.14159265;
	let bank: vec4f = skyline( origin, vec2f( sin( angle ), cos( angle ) ), bankRange( uv.y * 48. ), place );

	return vec4f( bank.xyz, sat( bank.w / 36. ) );

}

// Wind carries a single cloud sheet. Project it along the viewing
// direction for the sky and along the solar direction for the penumbra.

fn cloudCover( point: vec2f, seconds: f32 ) -> f32 {

	let parcel: vec2f = point - ( vec2f( 4.7, 1.8 ) * seconds );
	let mass: vec4f = noiseAt( parcel / 10700. );
	let billow: vec4f = noiseAt( ( parcel + ( 481. * mass.xy ) ) / 3220. );
	let moisture: f32 = ( mass.z + ( .67 * billow.x ) ) + ( .18 * billow.w );

	return smoothstep( .015, .315, moisture );

}

fn shade( uv: vec2f, cam: vec4f, env: vec4f ) -> vec3f {

	let t: f32 = env.x;
	let place: f32 = env.y;
	let pitch: f32 = cam.w;
	let ray: vec3f = normalize( vec3f( uv.x, cos( pitch ) + ( uv.y * sin( pitch ) ), -sin( pitch ) + ( uv.y * cos( pitch ) ) ) );
	let sun: vec3f = normalize( vec3f( .58 + ( .18 * cos( place * 2.1 ) ), .43 * cos( place * 2.8 ), .91 ) );
	var sky: vec3f = mix( vec3f( .82, .86, .86 ), vec3f( .23, .48, .68 ), smoothstep( 0., .65, ray.z ) );
	var occlusionWeight: f32 = 0.;
	var bankColor: vec3f = vec3f( 0. );
	var groundHit: vec2f = vec2f( 0. );

	// Intersect consecutive height samples, rather than drawing a series
	// of vertical curtains. Stop at the first positive-height crossing.

	if ( ( ( ray.z > -.54 ) && ( ray.z < .39 ) ) && ( cam.z < 80. ) ) {

		let bearing: vec2f = normalize( ray.xy );
		let angle: f32 = ray.z / length( ray.xy );
		let column: f32 = .5 + ( asin( clamp( bearing.x, -1., 1. ) ) / 3.14159265 );
		var before: f32 = cam.z;
		var last: f32 = 0.;
		var previous: vec4f = vec4f( 0. );

		for ( var j: i32 = 0; j < 48; j = j + 1 ) {

			let row: f32 = f32( j ) + .5;
			let reach: f32 = bankRange( row );
			let bank: vec4f = readBank( vec2f( column, row / 48. ) );
			let relief: f32 = bank.w * 36.;
			let elevation: f32 = cam.z + ( angle * reach );
			let clearance: f32 = elevation - relief;
			let pixelWidth: f32 = .025 + ( ( reach * .67 ) / env.w );

			if ( ( clearance <= pixelWidth ) && ( relief > .025 ) ) {

				let u: f32 = sat( before / max( .0001, before - clearance ) );
				let distanceHit: f32 = mix( last, reach, u );
				let height: f32 = mix( previous.w, bank.w, u ) * 36.;
				let point: vec2f = cam.xy + ( bearing * distanceHit );
				let fleck: vec4f = noiseAt( ( point + ( vec2f( .17, 1. ) * height ) ) / vec2f( 8., 14. ) );
				let tone: vec3f = mix( previous.xyz, bank.xyz, mix( 1., u, step( .01, last ) ) );
				let light: f32 = smoothstep( .35, 2.4, height + ( .52 * fleck.y ) );
				let fade: f32 = 1. - smoothstep( .11, .77, distanceHit / env.w );
				var face: vec3f = tone * ( ( .77 + ( .34 * light ) ) + ( fade * ( ( .32 * fleck.w ) + ( .23 * fleck.z ) ) ) );
				face = mix( face, vec3f( .37, .308, .21 ) * ( .91 + fleck.x ), 1. - smoothstep( .14, .55, height + ( .31 * fleck.z ) ) );
				let reliefLight: f32 = ( ( previous.w - bank.w ) * 36. ) / max( 1., reach - last );
				let surfaceColor: vec3f = mix( face, tone, smoothstep( 80., 415., distanceHit ) ) * ( 1. + ( .21 * clamp( reliefLight, -1., 1. ) ) );
				let visible: f32 = smoothstep( -.54, -.22, ray.z ) * ( 1. - smoothstep( .24, .39, ray.z ) );
				let coverage: f32 = ( ( ( ( 1. - occlusionWeight ) * ( 1. - smoothstep( -pixelWidth, pixelWidth, clearance ) ) ) * smoothstep( .04, .38, height ) ) * visible ) * ( 1. - smoothstep( 42., 80., cam.z ) );
				groundHit += point * coverage;
				bankColor += surfaceColor * coverage;
				occlusionWeight += coverage;

				if ( occlusionWeight > .998 ) {

					break;

				}

			}

			if ( elevation <= 0. ) {

				break;

			}

			before = max( 0., clearance );
			previous = bank;
			last = reach;

		}

	}

	if ( ray.z > 0. ) {

		let bearing: vec2f = normalize( ray.xy );
		let vapor: vec4f = noiseAt( ( bearing * vec2f( .51, .34 ) ) + vec2f( .0003 * t, ray.z * 1.36 ) );
		let highPoint: vec2f = cam.xy + ( ( ray.xy * max( .0, 1080. - cam.z ) ) / max( .06, ray.z ) );
		let cover: f32 = cloudCover( highPoint, t ) * smoothstep( .0, .225, ray.z );
		sky = mix( sky, vec3f( .899, .88, .824 ) + ( .12 * vapor.z ), .71 * cover );
		sky += ( vec3f( .11, .095, .075 ) * smoothstep( .06, .32, vapor.y + ( .45 * vapor.w ) ) ) * smoothstep( .04, .21, ray.z );

	}

	if ( ray.z >= 0. ) {

		let facing: f32 = sat( dot( ray, sun ) );
		let transmission: f32 = 1. - ( .78 * cloudCover( cam.xy + ( ( sun.xy * max( .0, 1080. - cam.z ) ) / sun.z ), t ) );
		let aureole: f32 = ( .135 * pow( facing, 26. ) ) + ( .86 * pow( facing, 7600. ) );

		return mix( sky + ( ( vec3f( 1., .844, .63 ) * aureole ) * transmission ), bankColor, occlusionWeight );

	}

	let dist: f32 = cam.z / max( .0001, -ray.z );
	var p: vec2f = cam.xy + ( ray.xy * dist );

	// Reproject oblique land rays to the profile intersection. Evaluate
	// ground materials there, keeping vertical faces for silhouettes.

	let roof: f32 = smoothstep( .031, .28, -ray.z ) * smoothstep( 3., 21., cam.z );
	let shift: vec2f = groundHit - p;
	let trust: f32 = 1. - smoothstep( 6., 21., length( shift ) );
	p += ( ( shift * roof ) * occlusionWeight ) * trust;

	// Each catchment has its own wind bearing and available fetch.

	let marine: f32 = 1. - smoothstep( .0, 1., place );
	let fetch: f32 = mix( .22 + ( ( .23 * sin( 2.4 * place ) ) * sin( 2.4 * place ) ), 1., marine );
	let azimuth: f32 = place * 1.72;
	let axis: vec2f = vec2f( cos( azimuth ), sin( azimuth ) );
	let crosswind: vec2f = vec2f( -axis.y, axis.x );
	let close: f32 = 1. - smoothstep( 12., 148., dist );

	if ( close > 0. ) {

		let lift: f32 = ( wave( vec2f( dot( p, axis ), dot( p, crosswind ) ) / 26.4, t / 6.4, 0. ).z * .49 ) * fetch;
		p += ( ( ray.xy * close ) * lift ) / min( -.1, ray.z );

	}

	let n: vec4f = noiseAt( ( p / 2540. ) + ( noiseAt( p / 9256. ).xy * .39 ) );
	let f: vec4f = noiseAt( p / 174. );
	let g: vec4f = noiseAt( vec2f( ( .82 * p.x ) + ( .57 * p.y ), ( .82 * p.y ) - ( .57 * p.x ) ) / 27.3 );
	var d: f32 = bed( p, place, n, f ) + ( .038 * g.r );

	// Tilted strata break into ledges and isolated stacks at the waterline.

	let cliff: f32 = marine * ( 1. - smoothstep( -592., -487., p.x ) );
	let strataUV: vec2f = vec2f( ( .81 * p.x ) + ( .58 * p.y ), ( .81 * p.y ) - ( .58 * p.x ) );
	let reef: vec4f = crownAt( ( ( strataUV + ( 8. * f.xy ) ) + ( 1.6 * g.xy ) ) / vec2f( 264., 157. ) );
	let ledgeHeight: f32 = ( cliff * smoothstep( -.08, .22, f.z + ( .48 * n.w ) ) ) * smoothstep( .21, .82, reef.x );
	let ledge: f32 = ledgeHeight * ( 1. - smoothstep( 2.1, 5.9, d ) );
	d -= 2.35 * ledge;
	let wind: f32 = sat( ( .54 + n.x ) + ( f.z * .4 ) );
	let windSpace: vec2f = vec2f( dot( p, axis ), dot( p, crosswind ) );
	let shelter: f32 = mix( .36, 1., smoothstep( .06, 2.1, d ) );
	let swell: vec4f = wave( windSpace / 26.4, t / 6.4, 0. );
	let w: vec4f = ( fetch * swell ) + ( ( .32 + ( .33 * fetch ) ) * wave( windSpace / 5.82, t / 5.6, 1. ) );
	let chop: vec2f = ( axis * w.x ) + ( crosswind * w.y );
	let footprint: f32 = ( dist * 1.12 ) / env.w;

	// Grazing pixels stretch along the line of sight. Remove unresolved
	// slope variance from the reflected ray and broaden the solar lobe.

	let span: f32 = footprint / max( .025, -ray.z );
	let glancing: f32 = 1. - smoothstep( .08, 1.61, span );
	let resolved: f32 = 1. - smoothstep( .06, 3.8, footprint );
	var slope: vec2f = ( ( chop * ( .54 + wind ) ) * resolved ) * shelter;
	slope += ( .034 * ( g.zw + f.xz ) ) * wind;
	let exposed: f32 = smoothstep( -250., -40., p.y ) + smoothstep( 300., 620., p.x );
	let shoal: f32 = 1. - smoothstep( 0., 8., d );
	let tip: vec2f = p - vec2f( -332., -196. );
	let shadow: f32 = ( ( 1. - smoothstep( -52., 39., tip.x ) ) * smoothstep( 0., 55., tip.y ) ) * ( 1. - smoothstep( 0., 350., -tip.x ) );
	let diffract: f32 = ( shadow * ( 1. - smoothstep( -70., 55., tip.x ) ) ) * ( 1. - smoothstep( 102., 332., length( tip ) ) );
	let path: f32 = mix( tip.y + ( .12 * tip.x ), length( tip ), diffract );
	let phase: f32 = ( .175 * ( ( path + ( 14. * n.x ) ) + ( shoal * 10. ) ) ) - ( t * 1.05 );
	slope += ( ( ( marine * .032 ) * cos( phase ) ) * mix( vec2f( .12, 1. ), normalize( tip + vec2f( .01 ) ), diffract ) ) * ( 1. - ( .7 * shadow ) );
	let grass: f32 = smoothstep( .06, .32, ( n.z + ( .25 * f.w ) ) + ( ( .18 * g.x ) * ( 1. - smoothstep( .23, 2., footprint ) ) ) ) * smoothstep( 1., 4., d );
	let sand: vec3f = vec3f( .87, .815, .69 );
	var bottom: vec3f = mix( sand, vec3f( .135, .23, .145 ), grass );
	var stone: f32 = ( ( 1. - smoothstep( 2., 6., d ) ) * ( 1. - smoothstep( -540., -465., p.x ) ) ) * smoothstep( -.13, .14, f.y + ( .47 * g.z ) );
	stone = max( stone, ledge );
	bottom = mix( bottom, vec3f( .132, .178, .14 ), stone );

	if ( place < .5 ) {

		if ( ( d > 0. ) && ( d < 15. ) ) {

			// Trace a refracted ray to the local bed and read the spectral
			// focusing channel at the sunward entry point.

			let bent: vec3f = refract( ray, normalize( vec3f( -slope, 1. ) ), .75 );
			let floorPoint: vec2f = p + ( ( bent.xy * d ) / max( .32, -bent.z ) );
			let bedPatch: vec4f = noiseAt( floorPoint / 46. );
			let detail: vec4f = noiseAt( floorPoint / vec2f( 4., 12. ) ) * ( 1. - smoothstep( .07, .82, footprint ) );
			let ripple: f32 = sin( ( ( ( floorPoint.y * 14. ) + ( floorPoint.x * 2.7 ) ) + ( 6. * detail.y ) ) + ( 4. * bedPatch.z ) );
			var focus: f32 = 0.;

			if ( footprint < 1.6 ) {

				let entry: vec2f = floorPoint + ( ( sun.xy * d ) * .87 );
				let gain: f32 = ( ( 346. * wave( entry / 26.4, t / 6.4, 0. ).w ) + 128. ) / 52.;
				focus = ( ( gain - 1. ) * .26 ) * ( 1. - smoothstep( .06, .68, footprint ) );

			}

			let meadow: f32 = smoothstep( .04, .28, ( n.z + ( .36 * bedPatch.w ) ) + ( .29 * detail.y ) ) * smoothstep( .88, 3.8, d );
			let exposure: f32 = smoothstep( .0, .48, d ) * ( 1. - smoothstep( 8., 15., d ) );
			bottom = mix( bottom, vec3f( .112, .196, .137 ), ( .74 * meadow ) * exposure );
			bottom *= 1. + ( exposure * ( ( ( ( .13 * bedPatch.x ) + ( .18 * detail.w ) ) + focus ) + ( ( .048 * ripple ) * ( 1. - smoothstep( .06, .32, footprint ) ) ) ) );

		}

		let rubble: f32 = 1. - smoothstep( 10., 21., ( mole( p ) + ( 3. * g.z ) ) + ( 2. * f.w ) );
		bottom = mix( bottom, vec3f( .159, .216, .193 ) + ( .18 * g.w ), rubble );

	}

	var deep: vec3f = vec3f( .012, .095, .15 );
	var absorb: vec3f = vec3f( .38, .16, .135 );

	// Backtrace along a curving plume. Its cross section spreads as the
	// current slows, with separate sources for the two tidal outlets.

	let delta: f32 = smoothstep( 1., 2., place );
	let drift: vec2f = mix( vec2f( -.49, -.29 ), vec2f( .37, -.63 ), delta ) * t;
	let run: f32 = max( 0., -p.y - mix( 151., 270., delta ) );
	let bend: f32 = mix( 38. - ( run * .86 ), 176. + ( run * .58 ), delta );
	let mouth: f32 = ( ( p.x - bend ) - ( 68. * n.y ) ) - ( 94. * sin( .006 * run ) );
	let jet: f32 = mix( min( abs( mouth ), abs( mouth - 639. ) ), abs( mouth ), delta );
	let halfWidth: f32 = mix( 74., 246., delta ) + ( .49 * run );
	let plume: f32 = exp( -jet / halfWidth ) * ( 1. - smoothstep( 740., 2050., run ) );
	let gyre: vec4f = noiseAt( ( ( p - drift ) / 7417. ) + vec2f( place * .256, .4 ) );
	var current: vec2f = ( ( ( p + vec2f( 318. * place, 0. ) ) - drift ) + ( vec2f( 57., 22. ) * n.xy ) ) + ( gyre.xy * 312. );
	current += vec2f( p.y * ( .11 + ( .19 * gyre.z ) ), 0. );
	current = mix( current, ( vec2f( mouth / ( 1. + ( run * .002 ) ), p.y ) - drift ) + ( gyre.yx * 152. ), .78 * smoothstep( -112., 156., run ) );
	let eddy: vec4f = noiseAt( current / vec2f( 382., 805. ) );
	let flow: vec4f = noiseAt( ( current + ( eddy.xy * 44. ) ) / vec2f( 720., 2150. ) );
	let silt: f32 = smoothstep( -.27, .34, ( ( ( ( flow.x + ( .35 * flow.y ) ) + ( .19 * eddy.z ) ) - ( .000085 * p.y ) ) - .06 ) + ( .48 * gyre.y ) );

	if ( ( place > .5 ) && ( place < 3.5 ) ) {

		let outflow: f32 = smoothstep( -40., 315., -p.y );
		let splay: f32 = plume * ( ( .72 + ( .38 * eddy.z ) ) + ( .53 * flow.x ) );
		let suspended: f32 = mix( .13 * silt, ( .08 * silt ) + ( .87 * splay ), outflow );
		bottom = vec3f( .42, .384, .29 );
		deep = mix( vec3f( .053, .151, .142 ), vec3f( .52, .46, .32 ), suspended * ( 1. - smoothstep( 2.1, 2.9, place ) ) );
		absorb = vec3f( 1.47, 1.05, 1.22 );

	}

	if ( ( place > .5 ) && ( place < 2.5 ) ) {

		let algae: vec4f = noiseAt( ( ( ( p - drift ) + ( gyre.xy * 514. ) ) + ( 144. * n.yx ) ) / 1643. );
		let front: f32 = smoothstep( -.012, .012, ( ( algae.z + ( .13 * eddy.y ) ) + ( .14 * n.z ) ) - ( .00013 * p.x ) );
		let bloom: f32 = smoothstep( .03, .38, ( eddy.w * .25 ) + algae.w ) * front;
		deep = mix( deep, vec3f( .315, .41, .162 ), ( bloom * .35 ) * ( 1. - smoothstep( 786., 2340., run ) ) );
		deep *= .89 + ( .14 * front );
		let seam: f32 = smoothstep( .35, .38, ( plume + ( .26 * eddy.y ) ) + ( .14 * flow.x ) );
		deep = mix( deep, vec3f( .497, .49, .376 ), ( seam * .27 ) * smoothstep( 0., 176., run ) );

	}

	if ( ( place > .5 ) && ( place < 1.5 ) ) {

		// Ebb streaks follow the same meandering coordinate as the channel.

		let throat: vec2f = ( p + ( 67. * n.xy ) ) + ( 5. * f.xy );
		let offset: f32 = ( throat.x + ( 92. * sin( .009 * throat.y ) ) ) + ( 93. * n.z );
		let influence: f32 = ( 1. - smoothstep( 42., 83., abs( offset ) ) ) * smoothstep( -230., -99., p.y );
		let velocity: f32 = .16 + ( .72 * smoothstep( .22, 2.4, d ) );
		let ebb: vec2f = vec2f( offset, throat.y + ( t * velocity ) );
		let curl: vec4f = noiseAt( ebb / vec2f( 171., 462. ) );
		let ribbons: vec4f = noiseAt( ( ebb + ( curl.xy * 9. ) ) / vec2f( 27., 343. ) );
		let tidalLoad: f32 = smoothstep( -.24, .32, curl.x + ( .58 * ribbons.y ) );
		let channel: vec3f = mix( vec3f( .045, .126, .118 ), vec3f( .317, .286, .179 ), .49 * tidalLoad );
		deep = mix( deep, channel, influence );
		let deposition: f32 = smoothstep( -.34, .26, ( f.z + ( .53 * g.y ) ) + ( .46 * curl.w ) );
		bottom = mix( vec3f( .214, .195, .133 ), vec3f( .503, .442, .316 ), deposition );
		slope += ( ( vec2f( ribbons.x, .31 * ribbons.w ) * .031 ) * influence ) * velocity;

	}

	if ( ( place > 1.5 ) && ( place < 2.5 ) ) {

		// Sand ribbons and gravel runs fan out with the distributaries.

		let station: f32 = p.y + ( 48. * n.y );
		let spread: f32 = 1. + ( 1.72 * smoothstep( -430., 380., -station ) );
		let lateral: f32 = ( ( ( p.x + ( .35 * station ) ) + ( 106. * n.y ) ) + ( 68. * sin( .006 * station ) ) ) / spread;
		let floodway: f32 = ( ( ( p.x - ( .52 * p.y ) ) - 306. ) + ( 251. * n.z ) ) + ( 61. * sin( .008 * p.y ) );
		let sideChannel: f32 = smoothstep( 95., 238., p.x ) * ( 1. - smoothstep( 50., 161., abs( floodway ) ) );
		let stream: vec2f = vec2f( mix( lateral, floodway, sideChannel ), station );
		let strata: vec4f = noiseAt( stream / vec2f( 149., 638. ) );
		let runnels: vec4f = noiseAt( ( stream + ( strata.xy * 12. ) ) / vec2f( 46., 290. ) );
		let bedload: f32 = smoothstep( -.18, .22, strata.y + ( .42 * runnels.w ) );
		let suspendedLoad: vec4f = noiseAt( ( stream + vec2f( 6. * strata.x, 1.12 * t ) ) / vec2f( 83., 880. ) );
		let milk: f32 = smoothstep( -.26, .26, suspendedLoad.y + ( .17 * runnels.x ) );
		let river: f32 = 1. - smoothstep( 256., 611., -p.y );
		bottom = mix( vec3f( .228, .207, .178 ), vec3f( .692, .597, .464 ), bedload );
		deep = mix( deep, vec3f( .437, .512, .434 ), river * ( .21 + ( .53 * milk ) ) );
		absorb = mix( absorb, vec3f( .83, .64, .79 ), river );

	}

	if ( ( place > 2.5 ) && ( place < 3.5 ) ) {

		// Map the two reaches and the turning channel to a common moving strip.

		let arc: vec2f = bendFrame( ( p + ( 67. * n.xy ) ) + ( 5. * f.xy ) );
		let radial: f32 = length( arc * vec2f( .76, 1. ) );
		let bank: f32 = mix( abs( arc.y ) - 365., radial - 430., smoothstep( -378., -113., arc.x ) );
		let distanceAlong: f32 = sign( arc.y ) * ( ( min( 0., arc.x ) - ( 430. * acos( clamp( ( arc.y * sign( arc.y ) ) / max( .1, radial ), 0., 1. ) ) ) ) + 675.44 );
		let speed: f32 = .38 + ( .84 * smoothstep( -54., 4., bank ) );
		let parcel: vec2f = vec2f( distanceAlong + ( t * speed ), bank + ( 12. * n.x ) );
		let strand: vec4f = noiseAt( parcel / vec2f( 1280., 107. ) );
		let filament: vec4f = noiseAt( ( parcel + ( strand.xy * 6. ) ) / vec2f( 354., 38. ) );
		let fleck: f32 = smoothstep( -.06, .31, strand.y + ( .36 * filament.x ) );
		let shoaling: f32 = ( ( 1. - smoothstep( -57., 24., bank ) ) * smoothstep( -144., -69., bank ) ) * smoothstep( -.26, .18, ( n.z + ( .18 * f.y ) ) + .16 );
		let suspension: f32 = ( .08 + ( .31 * shoaling ) ) * fleck;
		deep = mix( vec3f( .066, .145, .122 ), vec3f( .554, .467, .298 ), suspension );
		let bedforms: vec4f = noiseAt( vec2f( distanceAlong, bank ) / vec2f( 217., 31. ) );
		let gravel: f32 = smoothstep( -.25, .25, bedforms.x + ( .33 * g.z ) );
		bottom = mix( vec3f( .235, .228, .175 ), mix( vec3f( .497, .433, .309 ), vec3f( .818, .742, .574 ), gravel ), shoaling );
		absorb = vec3f( .94, .74, .83 );

	}

	if ( place > 3.5 ) {

		let region: vec4f = noiseAt( ( p / 12417. ) + vec2f( .127 * place, .367 ) );
		let pans: vec2f = saltPans( ( ( p + ( 67. * n.xy ) ) + ( 5. * f.xy ) ) + ( ( smoothstep( 530., 2650., length( p ) ) * region.xy ) * 1240. ), n );
		let brine: f32 = smoothstep( -5., 5., pans.x - pans.y );
		deep = mix( vec3f( .021, .076, .048 ), vec3f( .525, .235, .148 ), brine );
		bottom = mix( vec3f( .48, .56, .248 ), vec3f( .94, .73, .47 ), brine );
		absorb = vec3f( 1.45, .82, 1.18 );
		let edge: f32 = 1. - smoothstep( .0, 3.8, d );
		let mat: vec4f = noiseAt( ( p + ( f.yz * 3. ) ) / vec2f( 91., 126. ) );
		bottom = mix( bottom, vec3f( .764, .745, .465 ), edge * smoothstep( -.13, .37, mat.w + n.x ) );
		let saltFlow: vec2f = ( p + ( 61. * n.xy ) ) - ( vec2f( .17, .04 ) * t );
		let brackish: vec4f = noiseAt( saltFlow / vec2f( 744., 452. ) );
		let dense: f32 = smoothstep( -.26, .24, brackish.w + ( .63 * brackish.y ) );
		deep = mix( deep, mix( vec3f( .348, .128, .097 ), vec3f( .853, .457, .29 ), dense ), .56 * brine );
		deep += ( vec3f( .021, .071, .037 ) * smoothstep( .0, .32, flow.y + ( .38 * mat.z ) ) ) * edge;

	}

	var water: vec3f = mix( deep, bottom, exp( ( -absorb * max( d, 0. ) ) / max( .68, -ray.z ) ) );
	let gust: vec4f = noiseAt( ( p - ( vec2f( 2.1, .71 ) * t ) ) / 426. );
	slope *= .91 + ( .66 * gust.x );
	let ripples: vec4f = noiseAt( ( windSpace - ( vec2f( .34, .08 ) * t ) ) / vec2f( 1.7, 4.9 ) );
	slope += ( ( shelter * ( 1. - smoothstep( .01, .27, footprint ) ) ) * ( .026 + ( .059 * wind ) ) ) * ( ( ripples.x * axis ) + ( ripples.y * crosswind ) );
	let detailWeight: f32 = .16 + ( .84 * glancing );
	slope = mix( slope, slope * detailWeight, smoothstep( .0, .97, 1. + ray.z ) );
	let normal: vec3f = normalize( vec3f( -slope, 1. ) );
	let refl: vec3f = reflect( ray, normal );
	let fresnel: f32 = .022 + ( .91 * pow( 1. - sat( dot( -ray, normal ) ), 5. ) );
	water += ( ( ( ( vec3f( .013, .022, .021 ) * ( cos( phase ) + ( .42 * cos( ( ( phase * 1.38 ) + f.y ) + ( 3. * n.x ) ) ) ) ) * ( 1. - ( .6 * shadow ) ) ) * ( 1. - ( .84 * resolved ) ) ) * ( ( .14 + ( .72 * shoal ) ) + ( .7 * exp( -length( tip ) * .006 ) ) ) ) * marine;

	if ( place < .5 ) {

		// Outgoing cylindrical wave from the end of the breakwater.

		let radius: f32 = length( tip );
		let around: f32 = ( ( ( .183 * radius ) - ( t * 1.05 ) ) + ( 1.23 * n.w ) ) + ( .37 * f.y );
		let envelope: f32 = exp( -radius * .009 ) * ( 1. - smoothstep( 10., 86., -tip.y ) );
		let incoming: f32 = cos( phase ) * ( 1. - shadow );
		let scattered: f32 = cos( around ) * ( .38 + ( .62 * shadow ) );
		water += ( vec3f( .043, .061, .055 ) * envelope ) * ( incoming + scattered );

	}

	var radiance: vec3f = mix( vec3f( .79, .86, .89 ), vec3f( .23, .48, .68 ), sat( refl.z ) );

	// Test the reflected ray against the same polar profile. At each
	// range account for its offset from the observer after the bounce.

	if ( ( ( cam.z < 80. ) && ( ray.z > -.35 ) ) && ( abs( refl.z ) < .38 ) ) {

		let along: f32 = length( ray.xy ) * dist;
		let side: vec2f = vec2f( ray.y, -ray.x ) / length( ray.xy );
		let lateral: f32 = dot( refl.xy, side );
		let startAngle: f32 = asin( clamp( ray.x / length( ray.xy ), -1., 1. ) );
		let fade: f32 = smoothstep( -.35, -.18, ray.z ) * ( 1. - smoothstep( 42., 80., cam.z ) );
		let clearSky: vec3f = radiance;

		for ( var k: i32 = 47; k >= 0; k -= 2 ) {

			let row: f32 = f32( k ) + .5;
			let radius: f32 = bankRange( row );
			let travel: f32 = radius - along;

			if ( travel > 0. ) {

				let offset: f32 = ( lateral * travel ) / radius;
				let u: f32 = .5 + ( ( startAngle + offset ) / 3.14159265 );
				let mirror: vec4f = readBank( vec2f( u, row / 48. ) );
				let thickness: f32 = mirror.w * 36.;
				let height: f32 = abs( refl.z ) * travel;
				let blur: f32 = .21 + ( travel * ( .029 + ( .052 * ( 1. - glancing ) ) ) );
				let hit: f32 = smoothstep( .04, .66, thickness ) * ( 1. - smoothstep( thickness - blur, thickness + blur, height ) );
				radiance = mix( radiance, mirror.xyz, hit * fade );

			}

		}

		radiance = mix( radiance, clearSky, .1 + ( .36 * ( 1. - glancing ) ) );

	}

	water = mix( water, radiance, fresnel );
	let cloud: f32 = cloudCover( p + ( ( sun.xy * 1080. ) / sun.z ), t );
	let daylight: f32 = 1. - ( .48 * cloud );
	let shine: f32 = sat( dot( refl, sun ) );

	// Approximate the solar lobe by a Gaussian in angle. Add variance
	// from unresolved ripples and preserve its integral as it widens.

	let sharpness: f32 = 1536. - ( 890. * fetch );
	let lost: f32 = smoothstep( .018, .54, span );
	let variance: f32 = ( ( lost * ( .002 + ( .004 * wind ) ) ) * shelter ) + ( .007 * ( 1. - glancing ) );
	let peak: f32 = 1. / ( 1. + ( sharpness * variance ) );
	let flash: f32 = ( pow( shine, sharpness * peak ) * peak ) * resolved;
	water += ( vec3f( 1., .94, .76 ) * daylight ) * ( ( ( 1.48 + ( 1.35 * lost ) ) * flash ) + ( pow( shine, 72. ) * .1 ) );
	var foam: f32 = 0.;

	if ( place < .5 ) {

		let wash: f32 = 1. - smoothstep( .1, 2.25, d );
		let crest: f32 = smoothstep( .35, .91, sin( phase + ( f.x * 1.8 ) ) );
		let lace: f32 = noiseAt( ( p + ( vec2f( -.37, .79 ) * t ) ) / 34. ).w;
		foam = ( wash * ( ( ( .19 + ( .45 * crest ) ) + ( lace * .54 ) ) + ( f.y * .32 ) ) ) * ( .35 + ( .65 * sat( exposed ) ) );
		let breaker: f32 = sin( ( ( phase + ( 1.35 * f.z ) ) + ( 2.6 * n.y ) ) + ( 1.3 * flow.x ) );
		let trail: f32 = exp( -max( 0., d ) * .37 ) * ( ( .48 + lace ) + ( .27 * sin( phase - 1.6 ) ) );
		let age: f32 = fract( ( -phase + f.y ) * .159155 );
		let residue: f32 = noiseAt( ( ( p - ( vec2f( .31, 1.22 ) * t ) ) + ( f.xy * 4. ) ) / 53. ).w;
		let pores: f32 = noiseAt( ( p - ( vec2f( .55, .41 ) * t ) ) / 6.7 ).w;
		let curl: f32 = sin( ( phase + ( .83 * f.w ) ) + ( 1.48 * ledge ) );
		let impact: f32 = smoothstep( .04, .94, curl );
		let froth: f32 = mix( .19, .92, impact ) * smoothstep( -.37, .18, pores + ( .65 * lace ) );
		foam += stone * ( ( wash * ( .13 + froth ) ) + ( trail * .41 ) );
		foam += ( ( cliff * smoothstep( 1.05, 2.38, d ) ) * ( 1. - smoothstep( 2.38, 4., d ) ) ) * froth;
		foam += ( ( ( ( stone * smoothstep( 0., .11, age ) ) * ( 1. - smoothstep( .76, 1., age ) ) ) * exp( -age * 3.1 ) ) * smoothstep( -.24, .15, residue ) ) * ( 1. - smoothstep( 1., 6., d ) );
		foam += ( ( ( ( ( 1. - ( .84 * shadow ) ) * smoothstep( .55, .93, breaker ) ) * smoothstep( .7, 1.5, d ) ) * ( 1. - smoothstep( 1.5, 4., d ) ) ) * ( .16 + ( lace * .23 ) ) ) * smoothstep( -.19, .25, ( n.w + ( .64 * f.z ) ) + .16 );
		foam += wake( p - vec2f( mod_float_float( ( t * 5.2 ) + 296., 2600. ) - 480., -274. ), g.w );
		foam += wake( vec2f( 1., -1. ) * ( vec2f( 690. - mod_float_float( t * 4.1, 2400. ), 525. ) - p ), g.w );

	}

	var land: vec3f = mix( sand * .68, sand, smoothstep( .05, .95, -d ) );
	land = mix( land, vec3f( .285, .256, .214 ) + ( .22 * g.y ), stone * ( 1. - smoothstep( 1., 4., -d ) ) );
	var trees: f32 = smoothstep( .92, 2.6, ( ( -d + ( 1.9 * n.z ) ) + f.x ) + g.x );
	land = mix( land, mix( vec3f( .102, .183, .092 ), vec3f( .41, .428, .228 ), sat( ( .38 + n.w ) + f.y ) ), trees );

	if ( ( place > .5 ) && ( place < 3.5 ) ) {

		let marsh: f32 = smoothstep( .04, .74, ( -d + ( .49 * f.w ) ) + ( .53 * n.z ) );
		let mud: f32 = smoothstep( .15, .55, ( -d + ( .68 * n.y ) ) + ( .37 * f.y ) );
		let reed: vec3f = mix( vec3f( .115, .21, .139 ), vec3f( .39, .357, .236 ), sat( ( .29 + ( 1.25 * n.x ) ) + ( .54 * f.y ) ) );
		land = mix( vec3f( .32, .288, .234 ), reed, marsh );
		land = mix( land, mix( vec3f( .455, .432, .362 ), vec3f( .195, .29, .198 ), mud ), .43 * ( 1. - smoothstep( 2., 2.8, place ) ) );
		land *= 1. + ( ( .18 * noiseAt( p / 6.4 ).w ) * ( 1. - smoothstep( .4, 3., footprint ) ) );

	}

	if ( ( place > .5 ) && ( place < 1.5 ) ) {

		var tuft: vec4f = noiseAt( ( p + ( f.xy * 1.6 ) ) / vec2f( 12., 17. ) );
		tuft *= 1. - smoothstep( .15, 2.4, footprint );
		let patchwork: vec4f = noiseAt( ( ( p + ( 113. * n.xy ) ) + ( 13. * f.zw ) ) / vec2f( 549., 383. ) );
		let lush: f32 = smoothstep( .12, 1.12, ( -d + patchwork.z ) + ( .14 * f.y ) );
		let dormant: f32 = smoothstep( -.17, .29, ( patchwork.x + ( .49 * n.z ) ) + ( .17 * g.z ) );
		let canopyTone: vec3f = mix( vec3f( .148, .251, .139 ), vec3f( .361, .352, .22 ), dormant );
		land = mix( land, canopyTone * ( ( .92 + ( .48 * patchwork.w ) ) + ( .32 * tuft.w ) ), .63 * lush );
		let resolvedTuft: f32 = 1. - smoothstep( .17, 1.8, footprint );
		let clump: f32 = tussocks( p, f ) * resolvedTuft;
		let lee: f32 = tussocks( p + ( sun.xy * 1.7 ), f ) * resolvedTuft;
		let highWater: f32 = ( ( -d + ( .12 * f.y ) ) + ( .09 * tuft.w ) ) + ( .14 * clump );
		let wrack: f32 = 1. - smoothstep( .018, .056, abs( highWater - .13 ) );
		let marshEdge: f32 = smoothstep( .04, .31, highWater );
		let reeds: f32 = smoothstep( -.19, .13, ( tuft.y + f.w ) + ( .67 * n.x ) );
		var stems: vec3f = mix( vec3f( .217, .25, .124 ), vec3f( .398, .374, .219 ), reeds );
		stems *= ( .84 + ( .71 * tuft.w ) ) + ( .32 * g.z );
		let mud: vec3f = mix( vec3f( .202, .181, .144 ), vec3f( .433, .397, .328 ), smoothstep( .0, .26, highWater ) );
		land = mix( mix( mud, stems, marshEdge ), land, sat( smoothstep( .23, .89, highWater ) + ( .44 * smoothstep( .32, 3., footprint ) ) ) );
		land *= 1. - ( ( .25 * wrack ) * ( 1. - smoothstep( .45, 3., footprint ) ) );
		water = mix( water, mud, .63 * ( 1. - smoothstep( .04, .54, d ) ) );
		let fringe: f32 = 1. - smoothstep( .15, .83, abs( d ) );
		let shade: f32 = fringe * max( 0., lee - clump );
		land = mix( land, stems * ( .79 + ( .55 * clump ) ), fringe * clump ) * ( 1. - ( .51 * shade ) );
		water = mix( water, stems, clump * ( 1. - smoothstep( .0, .17, d ) ) ) * ( 1. - ( .46 * shade ) );

	}

	if ( ( place > 1.5 ) && ( place < 2.5 ) ) {

		let oldBed: f32 = abs( ( ( ( p.x + ( .67 * p.y ) ) + 288. ) + ( 162. * n.y ) ) + ( 57. * sin( ( .011 * p.y ) + ( 2. * n.x ) ) ) );
		var gravel: f32 = 1. - smoothstep( .15, 1.32, ( -d + ( 1.5 * n.z ) ) + ( .37 * f.w ) );
		gravel = max( gravel, .69 * ( 1. - smoothstep( 54., 141., oldBed + ( 62. * f.x ) ) ) );
		let wash: vec2f = vec2f( ( ( p.x + ( .34 * p.y ) ) + ( 108. * n.y ) ) + ( 31. * n.x ), p.y );
		let driftLines: vec4f = noiseAt( ( wash + ( 6. * f.zw ) ) / vec2f( 37., 312. ) );
		let coarse: vec4f = noiseAt( ( wash + ( 4.5 * g.xw ) ) / vec2f( 11., 79. ) );
		let ridge: f32 = driftLines.z + ( ( .43 * coarse.x ) * ( 1. - smoothstep( .4, 2., footprint ) ) );
		let litter: f32 = 1. - smoothstep( .01, .069, abs( ridge - .12 ) );
		let dry: vec3f = vec3f( .726, .684, .579 ) * ( 1. + ( .47 * ridge ) );
		var pebbles: vec3f = mix( vec3f( .294, .284, .256 ), dry, smoothstep( .04, .64, -d + ( .34 * ridge ) ) );
		pebbles *= 1. - ( ( .26 * litter ) * ( 1. - smoothstep( .15, .83, footprint ) ) );
		land = mix( land, pebbles, gravel );

	}

	if ( ( place > 2.5 ) && ( place < 3.5 ) ) {

		let scrollPoint: vec2f = bendFrame( p );
		let point: f32 = ( ( 1. - smoothstep( 365., 435., length( scrollPoint * vec2f( .76, 1. ) ) ) ) * smoothstep( 165., 434., scrollPoint.x ) ) * smoothstep( .0, .4, ( n.x + ( .32 * f.z ) ) + .18 );
		let levee: f32 = smoothstep( -.05, .14, -d ) * ( 1. - smoothstep( .25, 1.02, -d ) );
		land = mix( land, vec3f( .75, .672, .517 ), point * levee );

	}

	if ( place > 3.5 ) {

		let rim: f32 = ( ( -d + ( .38 * f.y ) ) + ( .14 * g.z ) ) + ( 1.45 * n.w );
		let drainage: f32 = abs( ( n.y + ( .12 * f.x ) ) + ( .025 * g.w ) );
		let terrace: f32 = ( ( rim + ( 6. * n.x ) ) + ( 1.3 * f.w ) ) + ( 6. * n.z );
		let fan: f32 = smoothstep( .015, .115, drainage ) * smoothstep( -52., 552., -p.x + ( 365. * n.w ) );
		let crust: f32 = smoothstep( .15, .43, rim ) * ( 1. - smoothstep( 2., 11., terrace ) );
		let seam: f32 = abs( fract( ( .44 * rim ) + ( .31 * n.z ) ) - .5 );
		let apron: f32 = 1. - smoothstep( 5., 16., terrace );
		land = mix( vec3f( .396, .341, .235 ), vec3f( .664, .565, .455 ), smoothstep( .4, 2., rim ) );
		land = mix( land, vec3f( .924, .92, .865 ), crust * ( .88 + ( .12 * sin( 12. * rim ) ) ) );
		land = mix( land, vec3f( .39, .436, .447 ), ( apron * smoothstep( 1., 6., rim ) ) * ( .43 + ( .56 * n.z ) ) );
		let minerals: vec4f = noiseAt( ( ( p + ( 27. * n.xy ) ) + ( f.zw * 5. ) ) / vec2f( 182., 351. ) );
		let salt: f32 = smoothstep( .5, 4., rim ) * fan;
		land = mix( land, vec3f( .76, .792, .784 ) + ( .12 * minerals.w ), salt );

		if ( ( d < 0. ) && ( footprint < 3. ) ) {

			let plate: vec2f = ( ( p + ( 79. * n.zw ) ) + ( 8.1 * f.zw ) ) + ( 1.9 * g.xy );
			let crack: f32 = saltCracks( plate / 13., .033 + ( .045 * footprint ) );
			let brackish: f32 = smoothstep( .12, 1., rim ) * ( 1. - smoothstep( 8., 17., terrace ) );
			land *= 1. - ( ( ( ( crack * .31 ) * brackish ) * smoothstep( -.19, .25, ( minerals.x + f.z ) + .08 ) ) * ( 1. - smoothstep( .19, 3., footprint ) ) );
			land += ( vec3f( .09, .078, .061 ) * minerals.y ) * brackish;

		}

		land *= ( .98 - ( ( .17 * ( 1. - smoothstep( .01, .08, seam ) ) ) * apron ) ) + ( .18 * n.w );

	}

	if ( place < .5 ) {

		let wall: f32 = mole( p );
		let joint: vec2f = p - vec2f( -418., -186. );
		let station: f32 = dot( joint, normalize( vec2f( 86., -10. ) ) );
		let along: f32 = min( 0., dot( joint, normalize( vec2f( 218., 152. ) ) ) ) + max( 0., station );
		let gap: f32 = 1. - smoothstep( .0, .032, abs( fract( along / 8.5 ) - .5 ) );
		let cobble: f32 = noiseAt( p / 6.2 ).w;
		let armor: vec3f = vec3f( .274, .268, .258 ) + ( .28 * cobble );
		var paving: vec3f = vec3f( .69, .66, .59 ) * ( ( 1. - ( .52 * gap ) ) + ( .13 * cobble ) );
		let coping: f32 = 1. - smoothstep( .21, .57, abs( wall - 3.4 ) );
		paving += vec3f( .19 ) * coping;
		land = mix( land, mix( armor, paving, 1. - smoothstep( 3.6, 4.1, wall ) ), 1. - smoothstep( 8., 11., wall + ( 2.7 * cobble ) ) );
		let beacon: f32 = length( tip );
		let beaconShadow: f32 = line( tip, vec2f( 0. ), -sun.xy * 9. );
		land *= 1. - ( .46 * ( 1. - smoothstep( .7, 1.8, beaconShadow ) ) );
		land = mix( land, vec3f( .87, .86, .75 ), 1. - smoothstep( 1.65, 2.25, beacon ) );
		land = mix( land, vec3f( .71, .185, .092 ), 1. - smoothstep( .62, 1.32, beacon ) );
		trees *= smoothstep( 9., 14., wall );

	}

	let bare: f32 = ( cliff * smoothstep( .16, .53, ledgeHeight ) ) * ( 1. - smoothstep( 1.86, 3.8, -d ) );
	let faceLight: f32 = sat( dot( ( reef.yz * 2. ) - vec2f( 1. ), vec2f( .78, .62 ) ) );
	land = mix( land, vec3f( .261, .249, .219 ) * ( ( .57 + ( .82 * faceLight ) ) + ( .53 * g.w ) ), bare );
	trees *= 1. - bare;
	let climate: vec4f = noiseAt( ( p / 9820. ) + vec2f( .132 * place, .46 ) );
	let climateWeight: f32 = smoothstep( 530., 1750., length( p ) );
	land *= 1. + ( climateWeight * ( ( .46 * climate.y ) + ( .24 * climate.z ) ) );
	let leaf: vec4f = noiseAt( p / vec2f( 23., 26. ) );
	let sunward: vec4f = noiseAt( ( p + vec2f( .73, 1.15 ) ) / vec2f( 23., 26. ) );
	let crown: f32 = smoothstep( -.19, .17, leaf.w + ( .32 * g.y ) );
	let occlusion: f32 = smoothstep( -.13, .14, sunward.w + ( .32 * g.y ) );
	let canopy: f32 = 1. + ( ( ( ( .39 * crown ) - ( .44 * occlusion ) ) + ( .22 * leaf.z ) ) * ( 1. - smoothstep( 1., 8., footprint ) ) );
	land *= ( ( 1. + ( .15 * g.w ) ) + ( .17 * f.x ) ) + ( .16 * n.y );

	if ( place < .5 ) {

		land *= mix( 1., canopy, max( trees, stone ) );

	}

	if ( ( d < -.25 ) && ( place < 3.5 ) ) {

		let tree: vec4f = stand( p, n );
		let cover: f32 = woodland( place, -d, n, f ) * ( 1. - bare );
		let visibleTree: f32 = 1. - smoothstep( .41, 2.4, footprint );
		let mask: f32 = cover * mix( .58, smoothstep( .06, .32, tree.x ), visibleTree );
		let crownNormal: vec3f = normalize( vec3f( ( 2. * tree.yz ) - vec2f( 1. ), .67 ) );
		let diffuse: f32 = sat( dot( crownNormal, sun ) );
		var foliage: vec3f = mix( vec3f( .065, .139, .085 ), vec3f( .275, .366, .138 ), mix( .5, tree.w, visibleTree ) );
		let filtered: f32 = 1. - smoothstep( .52, 3.8, footprint );
		foliage *= mix( 1., ( .56 + diffuse ) + ( .39 * g.w ), filtered );
		let caster: vec4f = stand( p + ( sun.xy * 5.4 ), n );
		let shade: f32 = ( cover * visibleTree ) * smoothstep( .14, .41, caster.x - tree.x );
		land = mix( land, foliage, mask ) * ( 1. - ( .41 * shade ) );

	}

	// Compare occupied height with the sun ray at a footprint-sized step.
	// This includes bare banks, low reed beds and the tops of tree crowns.

	if ( d < 1.6 ) {

		let strideM: f32 = clamp( footprint * 2., 3.8, 28. );
		let lit: vec2f = p + ( normalize( sun.xy ) * strideM );
		let litN: vec4f = noiseAt( ( lit / 2540. ) + ( noiseAt( lit / 9256. ).xy * .39 ) );
		let litF: vec4f = noiseAt( lit / 174. );
		let rise: f32 = -bed( lit, place, litN, litF );
		let wood: f32 = 1. - smoothstep( 3., 4., place );
		let leafHeight: f32 = wood * mix( 1.65, 7.8, marine );
		let here: f32 = max( 0., -d ) + ( ( leafHeight * smoothstep( .43, 1.56, -d + ( .51 * f.x ) ) ) * ( .83 + f.w ) );
		let there: f32 = max( 0., rise ) + ( ( leafHeight * smoothstep( .43, 1.56, rise + ( .51 * litF.x ) ) ) * ( .83 + litF.w ) );
		let grade: f32 = ( here - there ) / strideM;
		let shadeAmount: f32 = smoothstep( .0, .54, -grade );
		land *= 1. + ( .19 * clamp( grade * 2., -.8, 1. ) );
		land = mix( land, land * vec3f( .54, .65, .76 ), shadeAmount );
		water *= 1. - ( ( .31 * shadeAmount ) * ( 1. - smoothstep( .0, 1.6, d ) ) );

	}

	var col: vec3f = mix( land, mix( water, vec3f( .98 ), sat( foam * .89 ) ), smoothstep( -.05, .05, d ) );
	let illumination: vec3f = mix( vec3f( 1.05, 1.021, .975 ), vec3f( .743, .822, .922 ), cloud );
	col *= mix( illumination, vec3f( 1. ), fresnel * smoothstep( .0, .35, d ) );

	// Lift midtones with a shoulder that retains bright surf and salt.

	let gain: f32 = mix( 1.19, 1.83, smoothstep( .0, 1., place ) * ( 1. - smoothstep( 3., 4., place ) ) );
	col = ( col * gain ) / ( vec3f( 1. ) + ( max( col, vec3f( 0. ) ) * ( gain - 1. ) ) );
	let topView: f32 = roof * ( 1. - smoothstep( -.8, .14, d ) );
	occlusionWeight *= 1. - topView;

	return mix( mix( col, sky, max( smoothstep( 3500., 24000., dist ), 1. - smoothstep( 0., .021, -ray.z ) ) ), bankColor, occlusionWeight );

}
`
