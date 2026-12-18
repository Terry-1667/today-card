/*!
 * saju-2027 · engine.js
 * 2027 정미년 만세력·사주운세 계산 엔진 (순수 JavaScript, 외부 의존성 없음)
 *  - 60갑자 연주·월주·일주·시주 (절기 시각 기준, KST)
 *  - 오행 분포·지장간·십신·일간 강약·용신/희신
 *  - 2027 정미년 12개월 월별 운세 / 재물·직장·연애·건강 4대 운세 / 개운법 생성
 *  - 1899~2101 절기(12절) 시각 표 + 1900~2100 음양력 변환 표 내장
 */
(function (root) {
  'use strict';

  /* ───────────────────────── 기본 상수 ───────────────────────── */

  const STEMS       = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES    = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const STEM_EL   = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];               // 0 목 1 화 2 토 3 금 4 수
  const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];         // 자축인묘진사오미신유술해
  const EL_NAMES  = ['목', '화', '토', '금', '수'];
  const EL_HANJA  = ['木', '火', '土', '金', '水'];
  const EL_COLORS = ['#45b97c', '#f0695c', '#d9a441', '#a9b4c7', '#5b8def'];
  const EL_SOFT   = ['rgba(69,185,124,.16)', 'rgba(240,105,92,.16)', 'rgba(217,164,65,.16)', 'rgba(169,180,199,.16)', 'rgba(91,141,239,.16)'];

  // 지장간 (순서: 여기 → 중기 → 정기, 마지막이 정기=대표)
  const HIDDEN = [
    [9],          // 子 : 계
    [9, 7, 5],    // 丑 : 계 신 기
    [4, 2, 0],    // 寅 : 무 병 갑
    [0, 1],       // 卯 : 갑 을
    [1, 9, 4],    // 辰 : 을 계 무
    [4, 6, 2],    // 巳 : 무 경 병
    [2, 5, 3],    // 午 : 기 정 (병은 생지 여기) → [2,5,3]
    [3, 1, 5],    // 未 : 정 을 기
    [4, 8, 6],    // 申 : 무 임 경
    [6, 7],       // 酉 : 경 신
    [7, 3, 4],    // 戌 : 신 정 무
    [4, 8, 0]     // 亥 : 무 임 갑
  ];
  // 지장간 가중치 (여기/중기/정기)
  const HIDDEN_W = {
    1: [1.0],
    2: [0.4, 1.0],
    3: [0.2, 0.35, 1.0]
  };

  // 12절: 표 순서(1월→12월)  소한 입춘 경칩 청명 입하 망종 소서 입추 백로 한로 입동 대설
  const TERM_NAMES = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];
  // 각 절이 시작하는 월의 '월령 순서' (0=인월, 1=묘월 … 10=자월, 11=축월)
  const TERM_MONTH_ORDER = [11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const MONTH_BRANCH_NAME = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];

  const TERM_START_YEAR = 1899;
  const TERM_B36 = '05fh12771za22wv93v1a4tp55sml6rio7q2o8o3k9ljnaiit05p412gs1zjm2x4t3vav4tyr5swa6rsf7qch8odd9ltgaisk05yt12qg1ztb2xek3vkq4u8o5t686s2a7qma8on69m3aaj2h068s130e20382xod3vuf4ui85tfm6sbm7qvm8owl9mcuajc506ik13a720cz2xy23w414urv5tpd6slg7r5i8p6i9mmpajlz06sd13k020ms2y7v3wdv4v1p5tz86svc7rfe8pgc9mwhajvp05y312ps1zsm2xdq3vjq4u7i5t4w6s0x7qky8olw9m22aj1b067p12zg202c2xnj3vtk4uhd5ter6sas7qus8ovr9mbzajb906hn139b20c32xx73w364uqx5tob6skc7r4e8p5f9mloajkz06rd13iz20lq2y6s3wcq4v0j5ty06su37re48pf39mvaajuk05wx12ol1zrd2xch3vij4u6e5t3w6rzy7qjz8okv9m11aj0b066q12yf20182xmb3vs74ufw5td96s997qta8ou99mahaj9t06g9137y20ar2xvt3w1o4upe5tmt6siw7r318p439mkbajjk06pv13hi20k92y5c3wbb4uz35twl6ssp7rcu8pdv9mu3ajtb05vm12n71zpx2xb03vgz4u4p5t236ry47qi68oj89lziaiyt065712wt1zzk2xkm3vqk4uec5tbr6s7t7qrw8osz9m9baj8p06f4136p209c2xu93w034uns5tl86shc7r1h8p2l9miyajic06os13ge20j12y3y3w9q4uxe5tuu6sqz7rb58pc89msiajru05u912ly1zop2x9q3vfm4u3b5t0q6rwu7qgz8oi29lydaixp064412vt1zyl2xjl3vpe4ucz5ta86s677qqb8org9m7vaj7a06dr135f20852xt53vyy4uml5tjw6sfy7r048p199mhoajh206nh13f220hr2y2r3w8n4uwe5ttv6spy7ra38pb59mrhajqu05ta12kw1znl2x8l3veg4u255szj6rvj7qfm8ogn9lwyaiwb062t12ui1zxa2xia3vo54ubu5t996s5d7qpi8oql9m6xaj6b06cq134c20702xry3vxq4ule5tiu6sf07qz98p0f9mgsajg506mi13e220go2y1l3w7e4uv25tsh6soo7r8y8pa49mqhajpt05s512jp1zmc2x7a3vd64u0w5syd6ruj7qes8ofz9lweaivs062612tq1zwc2xh63vmw4uai5t7u6s3w7qo48opd9m5waj5f06bx133i20622xqu3vwh4uk15the6sdj7qxt8oz39mflajf206lj13d420fp2y0j3w674utt5tr86sng7r7q8p8y9mpeajot05ra12ix1zlk2x6f3vc44tzn5sww6rsx7qd48oeb9luraiu8060r12sf1zv52xg13vlr4u9a5t6k6s2l7qms8oo19m4kaj4306ak1325204q2xpk3vva4uiu5tg66sc97qwh8oxr9meaajds06k913bt20ed2xz63w4v4usg5tps6slw7r638p7a9mnqajn605pn12h91zjv2x4q3vai4ty55svk6rrq7qbx8od49ltjaisz05zg12r41ztq2xek3vk74u7p5t506s147qlc8oml9m33aj2l0692130p203a2xo23vto4uh65tei6sao7qv08owc9mcuajc906in13a520cp2xxj3w384uqv5toa6skj7r4x8p689mmrajm605ok12g21zik2x3d3v934twn5sty6rq17qab8obn9ls7airq05y712pr1zsa2xd13vin4u675t3j6rzp7qk08old9m20aj1m068412zm20222xmp3vs94ufs5td66s9f7qtu8ov99mbwajbh06i0139k20c02xwn3w244upk5tmw6sj37r3h8p4u9mlfajky05ng12f21zhm2x2d3v7y4tvf5ssr6roy7q9c8oaq9lrcaiqw05xe12p11zrl2xcc3vhv4u595t2g6ryi7qiu8oka9m0zaj0n067712ys201a2xlz3vrh4uev5tc36s867qsj8oty9manaja906gr138b20as2xvi3w144uon5tm06si77r2k8p3x9mkjajk405mm12e71zgq2x1g3v714tuh5srr6rnt7q828o9d9lpyaipk05w412ns1zqd2xb33vgl4u415t1b6rxg7qhr8oj59lzraizc065u12xe1zzw2xkk3vq34udj5taw6s757qrl8ot19m9oaj9806fo1376209m2xu93vzs4un85tkj6sgq7r158p2k9mj7ajiq05l512cn1zf32wzs3v5d4tsv5sq86rmf7q6u8o8b9lp0aiol05v312ml1zoz2x9k3vf14u2f5szp6rvv7qga8ohs9lykaiya064u12wd1zyr2xj93vol4ubx5t966s5d7qpu8orc9m83aj7q06ea135t20872xsr3vy64ulk5tix6sf77qzq8p189mhyajhk05k212bm1ze22wyp3v444trg5son6rkr7q558o6m9lndain105tl12l71znp2x8b3vdq4u115sy76rub7qeq8og99lx3aiws063c12uu1zx72xhr3vn64uaj5t7u6s427qok8oq49m6xaj6n06d6134o20702xrj3vwy4ukc5thm6sds7qy78ozo9mgeajg205im12a71zcm2wx73v2m4tq15snc6rjk7q408o5i9lm8ailw05sg12k11zmh2x703vcd4tzo5swx6rt57qdn8of79lw0aivq062a12tu1zw92xgr3vm34u9c5t6k6s2s7qnc8ooy9m5qaj5d06bu133b205o2xq83vvn4uj15tgd6sco7qx98oyx9mfqajfe05hv129a1zbn2ww63v1l4toy5sm76ric7q2t8o4f9llaail205rn12j51zlh2x5y3vb94tyj5svr6rry7qcf8oe29luzaiut061e12sw1zv52xfj3vks4u825t5e6s1p7qmc8oo09m4waj4p06ba132t20542xpi3vur4ui05tf86sbg7qvz8oxm9mefaje505gq128a1zap2wv73v0i4tnq5skx6rh57q1o8o3b9lk7aijy05qi12i21zkf2x4w3va64txe5suj6rqp7qb88ocx9ltvaitq060c12rv1zu62xel3vjt4u705t456s0b7qku8omh9m3daj35069q1317203i2xnx3vt84ugj5tdu6sa37qun8owa9md5ajcw05fh126z1z9b2wtr3uz24tmb5sjk6rfq7q078o1t9linaiif05p212gm1ziy2x3e3v8m4tvs5ssz6rp67q9q8obe9lsaais105yl12q11zsb2xco3vhw4u555t2f6rys7qji8olb9m29aj20068i12zw20242xmh3vrp4uey5tc76s8g7qt38ouu9mbrajbj05e1125g1z7p2ws23uxa4tkj5shr6re17pyn8o0f9lhgaiha05nw12fc1zhj2x1t3v6y4tu45srb6rnl7q898oa39lr6air505xu12pb1zri2xbq3vgr4u3u5t0z6rx97qhx8ojq9m0raj0m067912yr20102xla3vqe4udj5tar6s727qrs8otm9manajah05d3124l1z6w2wra3uwg4tjk5sgo6rcu7pxg8nz89lgaaig705mv12ef1zgq2x133v694ttb5sqd6rmi7q728o8v9lpyaipw05wk12o01zq82xai3vfn4u2t5t016rwb7qh08oiu9lzxaizu066h12xx20042xkf3vpk4ucs5ta06s687qqt8osj9m9iaj9d05c1123j1z5t2wq53uvb4tih5sfo6rbx7pwj8nya9lf8aif305lr12d91zfj2wzt3v4w4ts05sp76rli7q688o829lp4aip005vn12n41zpb2x9k3ven4u1q5syv6rv67qfw8ohr9lysaiym065512wj1zyp2xiy3vo34ub95t8h6s4u7qpm8orj9m8maj8g05az122c1z4g2woq3utv4th05se76rag7pv58nx19le5aie405ks12c81zec2wyi3v3j4tqk5snp6rjy7q4n8o6j9lnpainp05ud12ls1znu2x7w3vcu4tzv5sx36rth7qec8ogc9lxiaixg064412vj1zxn2xhr3vmq4u9r5t6x6s387qo08opw9m71aj6y059m12131z3a2wni3usi4tfh5scj6r8s7pti8nvf9lcmaicl05j912aq1zcv2wx13v1z4toy5sm06ria7q318o529lmcaime05t412kk1zmo2x6t3vbr4tyq5svt6rs17qcr8oep9lvwaivw062l12u01zw42xg93vl94u8a5t5g6s1r7qmi8oof9m5laj5k058911zp1z1v2wm13ur24te35sb86r7i7ps88nu49lbaaiba05i0129j1zbq2wvw3v0u4tnt5skv6rh47q1v8o3t9ll0aikz05rm12j11zl42x583va64tx65sud6rqs7qbp8odr9lv0aiuy061j12sw1zuy2xf23vk24u755t4c6s0p7qli8onj9m4raj4q057c11yq1z0s2wkw3upv4tcx5sa16r6c7pr58nt59lafaiah05h6128l1zal2wul3uzf4tmd5sji6rfw7q0s8o2w9lk8aike05r512il1zkm2x4l3v9d4tw95std6rpq7qam8oco9ltyaitz060p12s41zu72xe83vj24u5z5t326rzf7qkb8ome9m3oaj3p056d11xt1yzw2wk03uox4tbu5s8v6r547ppy8ns19l9dai9h05g8127o1z9s2wtu3uyp4tll5sik6rer7pzj8o1l9liyaij205ps12h51zj52x343v7y4tuw5ss06roc7q988obd9lspaist05zj12qw1zsw2xcv3vhq4u4q5t1v6ry87qj18ol19m2baj2d055311wj1yyl2wim3unh4tae5s7h6r3r7pol8nql9l7uai7x05en12631z852ws43uwv4tjp5sgr6rd57py38o099lhnaihr05og12fu1zhu2x1t3v6k4ttf5sqi6rmv7q7t8o9z9lrcaire05y112pc1zrb2xba3vg34u305t036rwg7qhe8ojl9m0zaj12053q11v21yx02wgy3ulr4t8n5s5p6r217pmy8np49l6kai6s05dl12501z6y2wqu3uvk4tid5sfe6rbp7pwl8nyq9lg6aige05n712el1zgi2x0c3v4z4trr5sou6rl97q6a8o8j9lpzaiq505ww12oa1zq92xa63vew4u1q5syt6rv77qg58oic9lzqaizv052m11u11yw32wg23uku4t7n5s4n6r0w7pls8nny9l5eai5l05cc123r1z5q2wpn3uub4th35se36rae7pvd8nxo9lf7aifg05m912dm1zfk2wzf3v454tqy5so06rkd7q5c8o7j9lozaip505vw12na1zp82x943vdu4u0o5sxr6ru57qf38oh99lyoaiyt051k11sy1yux2wet3ujj4t6d5s3f6qzs7pkr8nmy9l4eai4l05bd122s1z4s2wop3utd4tg55sd66r9j7pui8nwr9le8aiee05l312ce1zea2wy33v2r4tpi5sml6rj17q458o6i9lo0aio605uu12m31znx2x7q3vcf4tza5swe6rsu7qdw8og79lxqaixy050n11rz1ytu2wdn3uib4t545s256qyi7pjh8nlr9l3bai3l05ae121r1z3k2wn83urq4tee5sbe6r7t7psw8nva9lcyaida05k512bj1zdc2wx13v1j4to65sl76rhn7q2r8o549lmoaimx05tp12l31zmz2x6q3vba4txy5suw6rr97qcb8oeo9lw8aiwh04z911qm1ysj2wcd3ugx4t3l5s0h6qws7phs8nk59l1sai25058z120e1z2b2wm43uqp4tdc5sa96r6j7prh8ntt9lbgaibt05im129y1zbs2wvi3v014tmq5sjp6rg37q148o3h9ll3aile05s712jj1zld2x533v9o4twg5sti6rpx7qay8od99luraiv104xu11p91yr62way3ufk4t2a5rza6qvo7pgo8niy9l0hai0q057j11yw1z0r2wkh3uoy4tbk5s8j6r4z7pq58nsl9la9aiak05hb128m1zaf2wu43uyn4tlc5sid6rev7q028o2j9lk6aikf05r412id1zk42x3u3v8e4tv45ss56rol7q9q8oc69ltuaiu504ww11o61ypw2w9k3ue24t0p5rxp6qu47pf88nhq9kzhahzx056t11y51yzw2wji3unx4taj5s7i6r3x7pp28nrj9l9aai9p05gk127w1z9m2wt63uxj4tk35sh16rdi7pyq8o1a9lj0aije05q812hk1zjc2x2y3v7d4ttz5sqy6rnd7q8j8ob19lsrait404vy11nc1yp62w8w3udd4szz5rwv6qt77pea8ngq9kygahyv055r11x41yyw2wih3umv4t9e5s696r2l7pnq8nqa9l83ai8k05fh126t1z8j2ws43uwi4tj45sg26rci7pxo8o059lhvaii905p412gg1zi72x1u3v694tsw5spv6rma7q7e8o9u9lrhairu04uo11m11ynu2w7h3ubv4sye5rvb6qrp7pcu8nfb9kx1ahxg054b11vp1yxi2wh53ulj4t825s4z6r1f7pmm8np59l6wai7905e1125b1z702wqk3uuy4thi5seg6rax7pw68nys9lgkaigx05np12ew1zgk2x033v4i4tr45so46rkl7q5t8o8d9lq6aiql04tf11ko1ymd2w5x3uac4swx5rtw6qqc7pbi8ne19kvuahwc053811uj1yw62wfl3ujt4t685s346qzl7pkv8nni9l5eai5x05cu12461z5t2wp93uth4tfx5scv6r9e7puq8nxe9lf7aifn05mh12dt1zfi2wz13v3d4tpu5smr6rj77q4g8o739loxaipd04s711jh1yl72w4q3u914svg5rs96qom7p9u8nch9kueahuz051w11t81yux2wef3uiq4t575s226qyh7pjp8nmc9l4aai4u05bq12301z4m2wo23usb4tet5sbq6r867ptf8nw39ldyaieh05ld12cn1zea2wxp3v1z4toi5slg6rhx7q368o5s9lnmaio404r011id1yk32w3n3u7y4sug5rrd6qnu7p938nbo9ktiahu0050w11s81ytw2wdb3uhi4t3w5s0q6qx77pik8nla9l38ai3s05an121w1z3i2wmw3ur44tdk5sah6r717psg8nv79ld5aidn05kg12bn1zd82wwo3v0y4tng5ske6rgw7q278o4x9lmvainf04qa11hj1yj32w2h3u6n4st05rpv6qma7p7k8naa9ksbahsz04zz11rb1ysw2wc83ugc4t2p5rzk6qw17phe8nk59l25ai2r059p12101z2l2wlw3uq04tcc5s976r5p7pr38ntv9lbuaice05ja12ak1zc62wvk3uzp4tm25siv6rfb7q0n8o3e9lldaily04ou11g61yhu2w1a3u5j4srx5roq6ql57p6f8n949kr4ahrq04yp11pz1yrj2wav3uez4t1b5ry26quh7pfs8nil9l0nai1b058911zj1z122wkd3uog4tau5s7q6r487ppm8nsd9lacaiax05ht12931zan2wu03uy74tkm5shk6re27pze8o249lk2aikl04ni11es1ygd2vzq3u3t4sq45rmx6qjd7p4q8n7i9kpjahq504x311od1ypy2w9a3udd4szo5rwi6qt17peh8nhd9kzfai00056v11y11yzj2wit3umw4t995s656r2p7po68nr39l96ai9t05gn127t1z992wsi3uwl4tiy5sft6rcb7pxq8o0l9lipaije04mc11dl1yf32vyc3u2f4sor5rln6qi67p3l8n6f9kojahpa04wc11nm1yp22w883uc54syc5rv46qrn7pd48ng19ky8ahyz056011xb1yyt2whz3ulv4t825s4v6r1f7pmy8npw9l81ai8p05fn126x1z8h2wrs3uvu4ti45sex6rbf7pwv8nzr9lhwaiik04lj11ct1yed2vxn3u1o4snv5rkj6qgw7p298n559kncaho404v611mh1yo02w793ub94sxi5ru96qqp7pc48nf19kx8ahxy054y11w71yxn2wgv3ukw4t775s416r0k7pm08nov9l70ai7o05en125w1z7d2wqk3uuk4tgv5sdo6ra77pvl8nyf9lghaih504k411bf1ycz2vw93u0a4sml5rjf6qfy7p1f8n4b9kmeahn204u111l91ymq2w5w3u9u4sw15rst6qpc7paw8ndw9kw3ahwt053p11uv1yw92wfd3uja4t5i5s2c6qyx7pki8nnj9l5rai6g05dc124g1z5t2woz3usz4tfa5sc66r8r7pua8nxa9lfjaiga04j811ae1ybr2vut3tyo4skt5rhk6qe17ozj8n2j9kktahlo04sr11k01yle2w4f3u874sua5rr16qnl7p978nca9kukahve052e11tm1yv02we23uhw4t405s0s6qxd7piy8nm19l4cai5405c3123b1z4p2wns3urn4tdr5saf6r6w7pse8nvf9ldqaiej04hk118u1yab2vtg3txd4sjj5rg86qcp7oy78n189kjkahkf04ri11iq1yk42w363u6z4st35rps6qm97p7s8nav9kt8ahu4051711sf1yts2wct3ugl4t2p5rzg6qw07phk8nkm9l2vai3o05ap121y1z3d2wmh3uqd4tck5s9e6r607prk8nuk9lctaidl04gl117v1y9b2vse3tw84sib5rez6qbh7ox08n029kidahj704q911hi1yiy2w203u5t4srv5rol6ql57p6s8n9y9ksbaht4050211r71ysi2wbk3uff4t1l5ryf6qv17pgp8njv9l29ai3205a112151z2f2wlf3up84tbe5s856r4o7pq88ntc9lbpaicl04fn116v1y862vr63tuy4sh35rdv6qag7ow28mz69khkahih04pl11gt1yi32w103u4o4sqo5rne6qk07p5o8n8v9krbahs804zb11qj1yru2war3uee4t0c5rx16qtn7pfb8nii9l0xai1s058s11zz1z1b2wkc3uo44ta65s6x6r3h7pp58nsb9laqaibm04en115u1y762vq63ttw4sfw5rch6q8x7ouh8mxn9kg4ahh404o811fh1ygs2vzp3u3d4spb5rly6qih7p438n7a9kprahqp04xr11ox1yq72w933uct4syw5rvo6qsa7pdy8nh49kzjai0f057h11yo1yzz2wiw3uml4t8m5s5b6r1u7pnf8nqj9l8wai9s05gv12841z9h2wsg3uw54ti55sev6rbg7px48o0b9liqaijn';     // 1899~2101, 12절 × 4자(base36, 1월 1일 0시 KST부터의 분)
  const LUNAR_START_YEAR = 1900;
  const LUNAR_DATA = [93480,29984,59984,91301,25776,43440,87396,22176,46480,95522,29984,111190,45648,42160,84661,10960,22192,46738,55952,121127,59680,53840,107733,42336,11104,88916,27968,60048,125218,59680,53862,21168,42352,76645,46496,27968,60563,29840,92471,43312,21168,42422,43728,22176,111956,47680,46224,108850,43344,86743,21344,43728,88741,23328,55888,119971,54432,43352,43376,21856,43862,44368,27936,59988,59984,25760,51571,43440,87463,22176,46736,95525,46368,45648,91316,42160,84664,10960,22224,46742,55952,55584,119380,53840,107738,42336,11104,23382,27984,60048,125221,59680,53856,42339,42352,85352,13728,27984,93333,29840,26928,86708,21168,42416,87458,22176,111959,47680,46224,108853,43344,21200,43732,43856,88745,23840,55888,119974,54432,51536,86756,21856,43856,88866,27936,59990,29264,25776,51573,51888,21920,44387,46736,95531,46368,45648,107702,42160,19120,21941,23248,46752,111906,55584,119383,53840,42320,84693,19296,23376,55971,60560,125224,59680,53856,42342,42352,19808,27988,30032,29840,59699,26928,86711,21168,42416,87461,22176,46672,95396,46240,108888,43344,21200,43734,43856,23200,47700,55888,54432,117075,51552,103655,21856,43856,88869,27936,59984,58532,26800,51576,19120,21936,44390,46752,29984,94804,46160,43184,84402,19120];
  const LUNAR_NY_1900_JDN = 2415051;    // 1900-01-31

  /* ───────────────────────── 날짜 · 간지 유틸 ───────────────────────── */

  function mod(n, m) { return ((n % m) + m) % m; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function ymdToJDN(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function jdnToYMD(jdn) {
    const a = jdn + 32044;
    const b = Math.floor((4 * a + 3) / 146097);
    const c = a - Math.floor(146097 * b / 4);
    const d = Math.floor((4 * c + 3) / 1461);
    const e = c - Math.floor(1461 * d / 4);
    const m = Math.floor((5 * e + 2) / 153);
    const day = e - Math.floor((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * Math.floor(m / 10);
    const year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }

  // 60갑자 번호 (0=갑자 … 59=계해)
  function dayGanjiIndexByJDN(jdn) { return mod(jdn + 49, 60); }
  function dayGanjiIndex(y, m, d) { return dayGanjiIndexByJDN(ymdToJDN(y, m, d)); }

  function stemOf(idx) { return mod(idx, 60) % 10; }
  function branchOf(idx) { return mod(idx, 60) % 12; }

  function ganjiName(stem, branch) {
    return STEMS_HANJA[stem] + BRANCHES_HANJA[branch];
  }
  function ganjiNameKo(stem, branch) {
    return STEMS[stem] + BRANCHES[branch];
  }

  // KST 벽시계 기준 epoch(ms) — 날짜 비교용 (UTC 게터로 읽되 KST 벽시계 값을 그대로 씀)
  function wallMs(y, m, d, hh, mm) {
    return Date.UTC(y, m - 1, d, hh || 0, mm || 0, 0);
  }

  /* ───────────────────────── 절기(12절) ───────────────────────── */

  const _termCache = {};
  function termMinutes(year, termIdx) {
    if (year < TERM_START_YEAR || year > 2101) return null;
    const pos = (year - TERM_START_YEAR) * 48 + termIdx * 4;
    return parseInt(TERM_B36.substr(pos, 4), 36);
  }

  // 절기 시각 (KST 벽시계 → {y,m,d,hh,mm, wallMs})
  function getTermKST(year, termIdx) {
    const mins = termMinutes(year, termIdx);
    if (mins == null || isNaN(mins)) return null;
    const ms = Date.UTC(year, 0, 1, 0, 0, 0) + mins * 60000;
    const dt = new Date(ms);
    return {
      y: year, m: dt.getUTCMonth() + 1, d: dt.getUTCDate(),
      hh: dt.getUTCHours(), mm: dt.getUTCMinutes(),
      wallMs: ms, name: TERM_NAMES[termIdx]
    };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function termText(term) {
    return term.y + '-' + pad2(term.m) + '-' + pad2(term.d) + ' ' + pad2(term.hh) + ':' + pad2(term.mm);
  }

  /* ───────────────────────── 음양력 변환 ───────────────────────── */

  function lunarYearInfo(ly) {
    const i = ly - LUNAR_START_YEAR;
    if (i < 0 || i >= LUNAR_DATA.length) return null;
    const v = LUNAR_DATA[i];
    const leap = v & 15;
    const mask = v >>> 4;
    const ordered = [];
    for (let m = 1; m <= 12; m++) {
      ordered.push({ month: m, leap: false, len: (mask & (1 << (ordered.length))) ? 30 : 29 });
      if (leap && m === leap) {
        ordered.push({ month: m, leap: true, len: (mask & (1 << (ordered.length))) ? 30 : 29 });
      }
    }
    return { y: ly, leap: leap, months: ordered };
  }

  function lunarNewYearJDN(ly) {
    let jdn = LUNAR_NY_1900_JDN;
    for (let y = LUNAR_START_YEAR; y < ly; y++) {
      const info = lunarYearInfo(y);
      for (const mo of info.months) jdn += mo.len;
    }
    return jdn;
  }

  function leapMonthOf(ly) {
    const info = lunarYearInfo(ly);
    return info ? info.leap : 0;
  }

  // 특정 음력 월(윤달이면 leap=true)의 일수
  function lunarMonthDays(ly, lm, leap) {
    const info = lunarYearInfo(ly);
    if (!info) return 0;
    const found = info.months.find(function (x) { return x.month === lm && x.leap === !!leap; });
    return found ? found.len : 0;
  }

  function solarToLunar(y, m, d) {
    const jdn = ymdToJDN(y, m, d);
    if (jdn < LUNAR_NY_1900_JDN) return null;
    let ly = LUNAR_START_YEAR;
    let start = LUNAR_NY_1900_JDN;
    // 2100년 음력까지만 지원
    while (ly <= 2100) {
      const info = lunarYearInfo(ly);
      let total = 0;
      for (const mo of info.months) total += mo.len;
      if (jdn < start + total) {
        let off = jdn - start;
        for (const mo of info.months) {
          if (off < mo.len) {
            return { y: ly, m: mo.month, d: off + 1, leap: mo.leap };
          }
          off -= mo.len;
        }
      }
      start += total;
      ly++;
    }
    return null;
  }

  function lunarToSolar(ly, lm, ld, leap) {
    if (ly < LUNAR_START_YEAR || ly > 2100) return null;
    const days = lunarMonthDays(ly, lm, leap);
    if (!days || ld < 1 || ld > days) return null;
    let jdn = lunarNewYearJDN(ly);
    const info = lunarYearInfo(ly);
    for (const mo of info.months) {
      if (mo.month === lm && mo.leap === !!leap) {
        jdn += ld - 1;
        return jdnToYMD(jdn);
      }
      jdn += mo.len;
    }
    return null;
  }

  /* ───────────────────────── 사주 계산 ───────────────────────── */

  function yearPillarOf(y, m, d, hh, mm) {
    const w = wallMs(y, m, d, hh || 0, mm || 0);
    const ipchun = getTermKST(y, 1);
    let yy = y;
    if (ipchun && w < ipchun.wallMs) yy = y - 1;
    const stem = mod(yy - 4, 10);
    const branch = mod(yy - 4, 12);
    return { year: yy, stem: stem, branch: branch, ganji: ganjiName(stem, branch) };
  }

  // 가장 최근에 지나온 '절'을 찾아 월주 계산
  function monthPillarOf(y, m, d, hh, mm, yearStem) {
    const w = wallMs(y, m, d, hh || 0, mm || 0);
    let found = null;
    for (let yy = y - 1; yy <= y; yy++) {
      for (let idx = 0; idx < 12; idx++) {
        const t = getTermKST(yy, idx);
        if (t && t.wallMs <= w) {
          if (!found || t.wallMs > found.wallMs) found = t;
        }
      }
    }
    if (!found) found = getTermKST(y - 1, 11);
    const monthOrder = TERM_MONTH_ORDER[TERM_NAMES.indexOf(found.name)];
    const stem = mod((yearStem % 5) * 2 + 2 + monthOrder, 10);
    const branch = mod(monthOrder + 2, 12);
    return {
      stem: stem, branch: branch, monthOrder: monthOrder,
      term: found, ganji: ganjiName(stem, branch)
    };
  }

  function hourPillarOf(dayStem, hourValue) {
    const branch = Math.floor(mod(hourValue + 1, 24) / 2);
    const stem = mod((dayStem % 5) * 2 + branch, 10);
    return { stem: stem, branch: branch, ganji: ganjiName(stem, branch) };
  }

  const HOUR_LABELS = [
    '자시(子時) 00:00~00:59', '축시(丑時) 01:00~02:59', '인시(寅時) 03:00~04:59', '묘시(卯時) 05:00~06:59',
    '진시(辰時) 07:00~08:59', '사시(巳時) 09:00~10:59', '오시(午時) 11:00~12:59', '미시(未時) 13:00~14:59',
    '신시(申時) 15:00~16:59', '유시(酉時) 17:00~18:59', '술시(戌時) 19:00~20:59', '해시(亥時) 21:00~22:59',
    '야자시(夜子時) 23:00~23:59'
  ];

  function hourBranchIndex(hourValue) {
    return Math.floor(mod(hourValue + 1, 24) / 2);
  }

  /* ───────────────────────── 십신 ───────────────────────── */

  function tenGodOf(dayStem, otherStem) {
    const de = STEM_EL[dayStem], oe = STEM_EL[otherStem];
    const same = (dayStem % 2) === (otherStem % 2);
    if (oe === de) return same ? '비견' : '겁재';
    if ((de + 1) % 5 === oe) return same ? '식신' : '상관';
    if ((de + 2) % 5 === oe) return same ? '편재' : '정재';
    if ((oe + 2) % 5 === de) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }

  function mainHiddenStem(branch) {
    const h = HIDDEN[branch];
    return h[h.length - 1];
  }

  /* ───────────────────────── 해석 콘텐츠 ───────────────────────── */

  const DAY_MASTER = [
    { title: '하늘을 향해 곧게 뻗는 큰 나무', desc: '리더십과 추진력이 강하고, 한번 세운 뜻은 쉽게 굽히지 않습니다. 넓게 품으려는 기상이 있어 사람들이 따르지만, 가끔 융통성이 부족하다는 말을 듣기도 합니다.', good: '추진력 · 책임감 · 포부', caution: '고집 · 성급함' },
    { title: '바람에 꺾이지 않는 화초와 덩굴', desc: '부드럽고 적응력이 뛰어나 어떤 환경에서도 살아남는 끈기가 있습니다. 섬세하고 공감이 깊어 곁에 두면 편안한 사람이지만, 속마음을 잘 드러내지 않아 혼자 앓는 경우가 있습니다.', good: '유연함 · 섬세함 · 끈기', caution: '결단 지연 · 속앓이' },
    { title: '만물을 비추는 태양', desc: '밝고 열정적이며 솔직합니다. 어디서든 존재감이 크고 분위기를 띄우는 재주가 있습니다. 다만 감정의 기복이 있어 기세가 오를 때와 가라앉을 때의 차이가 큰 편입니다.', good: '활력 · 표현력 · 사교성', caution: '감정 기복 · 조급함' },
    { title: '어둠을 밝히는 촛불과 별빛', desc: '섬세하고 직관이 뛰어나며 마음 씀씀이가 따뜻합니다. 겉으로는 조용해 보여도 속에 강한 열정을 품고 있고, 분위기를 읽는 눈이 탁월합니다. 예민해 생각이 많아지는 것이 약점입니다.', good: '직관 · 따뜻함 · 집중력', caution: '예민함 · 생각 과다' },
    { title: '산처럼 묵직한 대지', desc: '듬직하고 신뢰감이 있으며 사람을 넓게 포용합니다. 급하게 흔들리지 않고 꾸준히 버티는 힘이 있어 주위의 기둥 같은 존재입니다. 다만 변화가 느리고 고집이 세다는 지적을 받을 수 있습니다.', good: '신뢰 · 포용력 · 꾸준함', caution: '느린 변화 · 고집' },
    { title: '만물을 기르는 기름진 밭흙', desc: '현실적이고 성실하며 주변을 세심하게 챙깁니다. 알뜰하고 실속이 있어 살림을 잘 꾸리는 사람이 많습니다. 다만 걱정이 많고 남의 부탁을 잘 거절하지 못해 지치기도 합니다.', good: '성실함 · 실속 · 배려', caution: '걱정 과다 · 거절 못함' },
    { title: '단단한 바위와 칼', desc: '결단력과 실행력이 강하고 옳고 그름을 분명히 합니다. 한번 마음먹으면 끝까지 밀고 나가는 추진력이 있습니다. 다만 직설적인 화법이 오해를 부를 수 있습니다.', good: '결단력 · 정의감 · 실행력', caution: '직설적 · 융통성 부족' },
    { title: '빛나게 다듬어진 보석', desc: '세련되고 미적 감각이 뛰어나며 자존심과 완벽주의를 갖고 있습니다. 작은 디테일까지 놓치지 않는 꼼꼼함이 강점이지만, 스스로에게 엄격해 예민해지기 쉽습니다.', good: '세련됨 · 완벽주의 · 감각', caution: '예민함 · 자존심' },
    { title: '대지를 감싸는 큰 바다', desc: '지혜롭고 스케일이 크며 어떤 상황에도 유연하게 적응합니다. 포용력이 있어 사람을 끌어당기고 큰일을 도맡는 기질이 있습니다. 다만 생각이 많아 변덕스럽다는 말이 따릅니다.', good: '지혜 · 포용력 · 유연함', caution: '변덕 · 산만함' },
    { title: '이슬과 단비처럼 스며드는 물', desc: '섬세한 관찰력과 풍부한 상상력, 직관을 가졌습니다. 조용히 깊이 생각하며 한 번 마음을 열면 정이 깊습니다. 생각이 많아 스스로를 소모하기 쉬운 것이 아쉬운 점입니다.', good: '관찰력 · 상상력 · 정', caution: '생각 과다 · 소모' }
  ];

  const TEN_GOD_INFO = {
    비견: { kw: '주도', short: '내가 중심이 되는 해', desc: '스스로 결정하고 밀고 나가야 하는 일이 많아지는 기운이에요. 동료·친구와의 합은 좋지만 경쟁도 함께 따라옵니다.' },
    겁재: { kw: '경쟁', short: '실력을 증명하는 해', desc: '경쟁과 승부가 치열해지는 대신, 그 안에서 실력을 확실히 증명하는 기운이에요. 지출 관리만 조심하면 됩니다.' },
    식신: { kw: '표현', short: '아이디어가 결과물이 되는 해', desc: '아이디어와 재능이 결과물로 나오기 쉬운 기운이에요. 먹거리·취미·창작에서 즐거운 일이 생깁니다.' },
    상관: { kw: '재능', short: '재능을 어필하는 해', desc: '재능을 적극적으로 드러낼 때 인정받는 기운이에요. 말과 행동이 예리해지니 구설만 조심하면 좋습니다.' },
    편재: { kw: '기회', short: '뜻밖의 기회가 오는 해', desc: '기회와 수입이 유연하게 흐르는 기운이에요. 움직일수록 재물이 따라오지만 과욕은 금물입니다.' },
    정재: { kw: '실속', short: '차곡차곡 쌓는 해', desc: '성실한 노력이 차곡차곡 쌓여 안정된 성과로 돌아오는 기운이에요. 저축·계약·관리가 빛을 봅니다.' },
    편관: { kw: '도전', short: '압박을 성장으로 바꾸는 해', desc: '압박과 책임이 강해지지만 이를 뚫고 나갈 때 실력과 입지가 단단해지는 기운이에요.' },
    정관: { kw: '승진', short: '책임과 자리가 주어지는 해', desc: '책임과 자리가 주어지고 규율 속에서 신뢰를 얻는 기운이에요. 승진·시험·공적인 일에 유리합니다.' },
    편인: { kw: '직관', short: '새로운 배움과 영감의 해', desc: '새로운 배움과 남다른 영감이 열리는 기운이에요. 자격증·공부·전환에 좋고, 잡생각만 다스리면 됩니다.' },
    정인: { kw: '귀인', short: '귀인과 도움을 얻는 해', desc: '윗사람과 귀인의 도움을 받기 쉬운 기운이에요. 배움과 자격, 충분한 휴식이 운을 키워 줍니다.' }
  };

  const EL_LUCK = [
    { color: '청록 · 연두', hex: '#45b97c', hex2: '#9fe0b4', number: '3 · 8', direction: '동쪽(東)', place: '숲·공원·서재처럼 나무와 책이 있는 곳', item: '화분, 나무 소재 소품, 새 책' },
    { color: '붉은색 · 주황', hex: '#f0695c', hex2: '#ffb199', number: '2 · 7', direction: '남쪽(南)', place: '햇볕이 잘 드는 창가·카페', item: '향, 따뜻한 조명, 붉은 포인트 소품' },
    { color: '황토 · 베이지', hex: '#d9a441', hex2: '#f2d59a', number: '5 · 10', direction: '중앙 · 남서(西南)', place: '흙과 산이 가까운 전원·테라스', item: '도자기, 황토색 패브릭, 단단한 플래너' },
    { color: '흰색 · 금속 회색', hex: '#c9d2e3', hex2: '#f3f5fa', number: '4 · 9', direction: '서쪽(西)', place: '깔끔하게 정리된 사무 공간', item: '금속 액세서리, 시계, 유리 소품' },
    { color: '검정 · 짙은 파랑', hex: '#5b8def', hex2: '#9db8ff', number: '1 · 6', direction: '북쪽(北)', place: '물가·조용한 실내 공간', item: '물병, 블루 라이트, 어두운 색 노트' }
  ];

  const EL_BALANCE = [
    { lack: '결단력과 시작하는 힘이 약해질 수 있어요. 루틴 만들기, 야외 활동, 초록색 소품이 도움이 됩니다.', many: '고집과 경직됨이 올라올 수 있어요. 내려놓기와 정리정돈, 금속·흰색 소품으로 균형을 잡으세요.' },
    { lack: '열정과 표현력이 아쉬울 수 있어요. 햇볕 쬐기, 밝은 색 옷, 사람을 만나는 약속이 약이 됩니다.', many: '성급함과 감정 기복이 커질 수 있어요. 규칙적인 수면과 파란색 소품, 짧은 명상으로 식혀 주세요.' },
    { lack: '안정감과 중심이 흔들리기 쉬워요. 규칙적인 식사와 황토색 소품, 단단한 플래너가 중심을 잡아 줍니다.', many: '생각이 많아지고 변화가 느려질 수 있어요. 산책과 나무 소재, 가벼운 책 읽기로 기운을 돌리세요.' },
    { lack: '규율과 마무리하는 힘이 아쉬울 수 있어요. 손글씨 연습, 흰색 소품, 책상 정리로 결을 세우세요.', many: '예민함과 고집이 올라올 수 있어요. 물가 산책과 가벼운 운동, 어두운 색 소품이 도움이 됩니다.' },
    { lack: '직관과 휴식이 부족해질 수 있어요. 충분한 수분 섭취, 수영·목욕, 짙은 파랑 소품을 챙기세요.', many: '생각이 많아지고 마음이 가라앉기 쉬워요. 낮 시간 산책과 햇빛, 주황색 소품으로 기운을 올리세요.' }
  ];

  const EL_BODY = ['간·눈·근육·신경', '심장·혈관·수면', '위장·소화·피부', '폐·호흡·피부', '신장·방광·허리'];

  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  /* ───────────────────────── 강약 · 용신 ───────────────────────── */

  function analyze(dayStem, pillars) {
    const de = STEM_EL[dayStem];
    const elWeight = [0, 0, 0, 0, 0];
    const list = [pillars.year, pillars.month, pillars.day, pillars.hour];

    // 천간 가중치
    list.forEach(function (p, i) {
      if (!p) return;
      elWeight[STEM_EL[p.stem]] += (i === 1 ? 1.1 : 1.0);
    });
    // 지지 지장간 가중치 (월지 ×1.5)
    list.forEach(function (p, i) {
      if (!p) return;
      const hs = HIDDEN[p.branch];
      const ws = HIDDEN_W[hs.length];
      const mult = (i === 1 ? 1.5 : 1.0);
      hs.forEach(function (s, k) {
        elWeight[STEM_EL[s]] += ws[k] * mult;
      });
    });

    const total = elWeight.reduce(function (a, b) { return a + b; }, 0) || 1;
    const elPct = elWeight.map(function (v) { return Math.round((v / total) * 1000) / 10; });

    const inEl = (de + 4) % 5; // 인성
    const support = elWeight[de] + elWeight[inEl];
    const sPct = Math.round((support / total) * 1000) / 10;

    let label = '중화';
    if (sPct >= 56) label = '신강';
    else if (sPct < 42) label = '신약';

    // 월지(계절)가 나를 돕는지
    const monthEl = mainHiddenStem(pillars.month.branch);
    const monthBranchEl = STEM_EL[monthEl];
    const deukryeong = (monthBranchEl === de || monthBranchEl === inEl);

    return { de: de, elWeight: elWeight, elPct: elPct, support: sPct, label: label, deukryeong: deukryeong, inEl: inEl };
  }

  function decideYongsin(dayStem, an) {
    const de = an.de;
    const 인성 = (de + 4) % 5, 비겁 = de, 식상 = (de + 1) % 5, 재성 = (de + 2) % 5, 관성 = (de + 3) % 5;
    const w = an.elWeight;
    let yong, hee, gi, gu = null;
    if (an.label === '신강') {
      const fav = [관성, 식상, 재성].slice().sort(function (a, b) { return w[a] - w[b]; });
      yong = fav[0]; hee = fav[1]; gi = 인성; gu = 비겁;
    } else if (an.label === '신약') {
      yong = 인성; hee = 비겁;
      const others = [0, 1, 2, 3, 4].filter(function (e) { return e !== yong && e !== hee; });
      others.sort(function (a, b) { return w[b] - w[a]; });
      // 관성(나를 극하는 기운)이 어느 정도 있으면 기신으로, 아니면 가장 강한 오행을 기신으로
      gi = (w[관성] >= w[others[0]] * 0.5) ? 관성 : others[0];
      const rest = others.filter(function (e) { return e !== gi; }).sort(function (a, b) { return w[b] - w[a]; });
      gu = rest[0] != null ? rest[0] : null;
    } else {
      const sorted = [0, 1, 2, 3, 4].slice().sort(function (a, b) { return w[a] - w[b]; });
      yong = sorted[0]; hee = sorted[1]; gi = sorted[4]; gu = sorted[3];
    }
    const roles = ['한신', '한신', '한신', '한신', '한신'];
    roles[yong] = '용신'; roles[hee] = '희신'; roles[gi] = '기신';
    if (gu != null && roles[gu] === '한신') roles[gu] = '구신';
    return { yong: yong, hee: hee, gi: gi, gu: gu, roles: roles, tenGods: { 인성: 인성, 비겁: 비겁, 식상: 식상, 재성: 재성, 관성: 관성 } };
  }

  function roleRank(role) {
    const t = { '용신': 4, '희신': 3, '한신': 2, '구신': 1, '기신': 0 };
    return t[role] != null ? t[role] : 2;
  }

  function isClash(b1, b2) { return mod(b1 - b2, 12) === 6; }
  function isCombine(b1, b2) {
    const pairs = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
    return pairs.some(function (p) { return (p[0] === b1 && p[1] === b2) || (p[0] === b2 && p[1] === b1); });
  }

  /* ───────────────────────── 2027 월별 운세 ───────────────────────── */

  function monthlyFortunes(dayStem, dayBranch, an, ys, y2027) {
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const mid = y2027 + '-' + pad2(m) + '-15';
      const yy = parseInt(mid.slice(0, 4), 10), mm = parseInt(mid.slice(5, 7), 10), dd = 15;
      const yp = yearPillarOf(yy, mm, dd, 12, 0);
      const mp = monthPillarOf(yy, mm, dd, 12, 0, yp.stem);
      const stemGod = tenGodOf(dayStem, mp.stem);
      const bMain = mainHiddenStem(mp.branch);
      const branchGod = tenGodOf(dayStem, bMain);
      const stemEl = STEM_EL[mp.stem], brEl = STEM_EL[bMain];
      let s = 50 + (roleRank(ys.roles[stemEl]) - 2) * 7 + (roleRank(ys.roles[brEl]) - 2) * 6;

      // 신강/신약에 따른 기운 소모 보정
      const drain = [ys.tenGods.식상, ys.tenGods.재성, ys.tenGods.관성];
      const feed = [ys.tenGods.인성, ys.tenGods.비겁];
      if (an.label === '신약' && drain.indexOf(stemEl) >= 0) s -= 3;
      if (an.label === '신약' && feed.indexOf(stemEl) >= 0) s += 3;
      if (an.label === '신강' && feed.indexOf(stemEl) >= 0) s -= 3;
      if (an.label === '신강' && drain.indexOf(stemEl) >= 0) s += 3;

      const clash = isClash(mp.branch, dayBranch);
      const comb = isCombine(mp.branch, dayBranch);
      if (clash) s -= 6;
      if (comb) s += 4;

      s = Math.round(clamp(s, 28, 96));
      months.push({ month: m, raw: s, mp: mp, stemGod: stemGod, branchGod: branchGod, clash: clash, comb: comb, brEl: brEl });
    }

    // 12개월 안에서 상대 순위로 등급을 나눠 한 해의 흐름이 균형 있게 보이도록 함
    const order = months.map(function (x, i) { return i; }).sort(function (a, b) {
      return months[b].raw - months[a].raw || a - b;
    });
    const rankOf = [];
    order.forEach(function (idx, r) { rankOf[idx] = r; });

    return months.map(function (mt, i) {
      const r = rankOf[i];
      const tone = r < 2 ? '최고의 달' : r < 5 ? '좋은 달' : r < 9 ? '무난한 달' : '조심할 달';
      const advice = tone === '최고의 달' ? '중요한 결정과 도전을 이 달에 몰아보세요.'
        : tone === '좋은 달' ? '기회가 보이면 적극적으로 움직이기 좋아요.'
        : tone === '무난한 달' ? '차분히 실력을 쌓고 무리하지 않는 것이 좋아요.'
        : '새로운 일은 미루고 몸과 마음을 돌보는 데 집중하세요.';
      const mp = mt.mp;
      const godInfo = TEN_GOD_INFO[mt.stemGod];
      const bGodInfo = TEN_GOD_INFO[mt.branchGod];
      const brRole = ys.roles[mt.brEl];
      let brLine;
      if (brRole === '용신' || brRole === '희신') brLine = EL_NAMES[mt.brEl] + ' 기운이 사주에 힘을 보태 기회가 열리는 달이에요.';
      else if (brRole === '기신') brLine = EL_NAMES[mt.brEl] + ' 기운이 다소 부담으로 다가오니 서두르지 않는 편이 좋아요.';
      else brLine = EL_NAMES[mt.brEl] + ' 기운이 무난하게 흐르는 달이에요.';
      let extra = '';
      if (mt.clash) extra += ' 월지가 일지와 충(沖)해 이동·변동이 생기기 쉬워요.';
      if (mt.comb) extra += ' 월지가 일지와 합(合)해 사람과의 인연이 좋아지는 달이에요.';
      return {
        month: mt.month,
        branch: mp.branch,
        ganji: mp.ganji,
        ganjiKo: STEMS[mp.stem] + BRANCHES[mp.branch] + '월',
        stemGod: mt.stemGod,
        branchGod: mt.branchGod,
        score: mt.raw,
        rank: r + 1,
        tone: tone,
        title: godInfo.kw + '의 달 · ' + bGodInfo.kw,
        text: '2027년 ' + mt.month + '월은 ' + STEMS_HANJA[mp.stem] + BRANCHES_HANJA[mp.branch] + '월, ' + STEMS[mp.stem] + BRANCHES[mp.branch] + '의 기운이 들어옵니다. ' + godInfo.desc + ' ' + brLine + extra + ' ' + advice,
        advice: advice
      };
    });
  }

  /* ───────────────────────── 영역별 운세 ───────────────────────── */

  function areaFortunes(dayStem, gender, an, ys) {
    const de = an.de;
    const el = ys.tenGods;
    const w = an.elWeight;
    const total = w.reduce(function (a, b) { return a + b; }, 0) || 1;
    const pct = function (e) { return w[e] / total * 100; };
    const rk = function (e) { return roleRank(ys.roles[e]); };

    // 재물운
    let wealth = Math.round(clamp(41 + rk(el.재성) * 9 + Math.min(pct(el.재성) * 3.2, 12) + (STEM_EL[3] === el.재성 ? 2 : 0), 34, 96));
    let wealthText;
    if (wealth >= 78) wealthText = '재물운이 활짝 열리는 해입니다. ' + EL_NAMES[el.재성] + ' 기운이 용신을 도와 수입·투자·부업에서 결실이 기대돼요. 다만 들어오는 만큼 새는 곳도 생기니 큰 지출은 달 초에 계획하고, ' + EL_NAMES[el.재성] + ' 기운이 약한 달에는 과감한 베팅을 피하세요.';
    else if (wealth >= 60) wealthText = '안정적인 재물운입니다. 성실하게 일한 만큼 차곡차곡 쌓이는 흐름이에요. ' + EL_NAMES[el.재성] + ' 기운을 보충하는 저축·관리 습관이 수익을 키웁니다.';
    else wealthText = '재물운은 다소 신중하게 다뤄야 하는 해입니다. ' + EL_NAMES[el.재성] + ' 기운이 부족해 충동 지출이나 무리한 투자에 약해질 수 있어요. 고정지출을 점검하고 확실한 것에만 투자하세요.';

    // 직장/사업운
    let career = Math.round(clamp(42 + rk(el.관성) * 8 + Math.min(pct(el.관성) * 3.2, 12) + rk(el.식상) * 2, 34, 96));
    let careerText;
    if (career >= 78) careerText = '직장·사업운이 강한 해입니다. ' + EL_NAMES[el.관성] + ' 기운이 자리를 잡아 주어 승진·이직·수주에 유리해요. 식상의 기운도 받쳐 주니 아이디어를 적극적으로 제안해 보세요.';
    else if (career >= 60) careerText = '직장·사업운은 무난한 편입니다. ' + EL_NAMES[el.관성] + ' 기운을 꾸준히 키우면 연말에 결실이 보입니다. 급한 승부보다 한 수 앞을 보는 계획이 통하는 해예요.';
    else careerText = '직장·사업운은 기반을 다지는 해입니다. ' + EL_NAMES[el.관성] + ' 기운이 약해 큰 변화보다 실력·자격·포트폴리오를 쌓는 데 집중하는 편이 안전해요. 상사·거래처와의 관계에서는 말을 아끼세요.';

    // 연애/대인운
    const spouseEl = gender === 'f' ? el.관성 : el.재성;
    let love = Math.round(clamp(44 + rk(el.비겁) * 5 + rk(el.인성) * 5 + Math.min(pct(spouseEl) * 3.5, 12) + (rk(spouseEl) - 2) * 4, 34, 96));
    let loveText;
    if (love >= 78) loveText = '인연의 기운이 밝은 해입니다. ' + EL_NAMES[spouseEl] + ' 기운이 살아나 솔로라면 새 만남, 연인이 있다면 한 단계 진전을 기대할 수 있어요. 인성의 기운도 있어 주변이 따뜻하게 도와줍니다.';
    else if (love >= 60) loveText = '대인운이 무난한 해입니다. ' + EL_NAMES[spouseEl] + ' 기운이 완만하게 흐르니 오랜 인연을 소중히 챙기면서 천천히 마음을 열어 가세요.';
    else loveText = '관계에서는 서두르지 않는 것이 좋은 해입니다. ' + EL_NAMES[spouseEl] + ' 기운이 약해 오해가 생기기 쉬워요. 감정 표현을 평소보다 자주, 그리고 분명하게 해 주세요.';

    // 건강운
    const maxW = Math.max.apply(null, w), minW = Math.min.apply(null, w);
    let maxEl = 0, minEl = 0;
    for (let i = 0; i < 5; i++) { if (w[i] === maxW) maxEl = i; if (w[i] === minW) minEl = i; }
    const imbalance = Math.round((maxW - minW) / total * 100);
    let health = Math.round(clamp(88 - imbalance * 0.95, 42, 92));
    const healthText = '가장 부족한 ' + EL_NAMES[minEl] + '(' + EL_HANJA[minEl] + ') 기운이 ' + EL_BODY[minEl] + ' 부위와 연결됩니다. ' +
      EL_BALANCE[minEl].lack + ' 반대로 ' + EL_NAMES[maxEl] + ' 기운이 넘쳐 ' + EL_BALANCE[maxEl].many;

    return [
      { key: 'wealth', icon: '💰', name: '재물운', score: wealth, text: wealthText },
      { key: 'career', icon: '🏢', name: '직장·사업운', score: career, text: careerText },
      { key: 'love', icon: '💞', name: '연애·대인운', score: love, text: loveText },
      { key: 'health', icon: '🌿', name: '건강운', score: health, text: healthText }
    ];
  }

  /* ───────────────────────── 신살 · 액운 ───────────────────────── */

  // 삼합(三合): 寅午戌→0(화) 申子辰→1(수) 巳酉丑→2(금) 亥卯未→3(목)
  const SAMHAP_GROUP = { 2: 0, 6: 0, 10: 0, 8: 1, 0: 1, 4: 1, 5: 2, 9: 2, 1: 2, 11: 3, 3: 3, 7: 3 };
  const SINSAL_DOHWA  = [3, 9, 6, 0];     // 화 도화 卯 · 수 도화 酉 · 금 도화 午 · 목 도화 子
  const SINSAL_HWAGAE = [10, 4, 1, 7];    // 화 戌 · 수 辰 · 금 丑 · 목 未
  const SINSAL_YEOKMA = [8, 2, 11, 5];    // 화 申 · 수 寅 · 금 亥 · 목 巳
  const MOKYOK_BRANCH = [0, 5, 3, 8, 3, 8, 6, 11, 9, 2];                       // 일간별 12운성 목욕지 (도화일주)
  const HONGYEOM_BRANCH = [6, 8, 2, 7, 4, 4, 10, 9, 0, 8];                     // 甲午 乙申 丙寅 丁未 戊辰 己辰 庚戌 辛酉 壬子 癸申
  const CHEONEUL_BRANCH = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]]; // 甲戊庚 丑未 · 乙己 子申 · 丙丁 亥酉 · 辛 午寅 · 壬癸 卯巳
  const MUNCHANG_BRANCH = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];                     // 甲巳 乙午 丙申 丁酉 戊申 己酉 庚亥 辛子 壬寅 癸卯
  const HAKDANG_BRANCH  = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];                     // 일간 장생지: 甲亥 乙午 丙寅 丁酉 戊寅 己酉 庚巳 辛子 壬申 癸卯
  const YANGIN_BRANCH   = [3, -1, 6, -1, 6, -1, 9, -1, 0, -1];                 // 양간: 甲卯 丙午 戊午 庚酉 壬子
  const BAEKHO_IDX = [40, 31, 22, 13, 4, 58, 49];     // 甲辰 乙未 丙戌 丁丑 戊辰 壬戌 癸丑 (7일주)
  const GOEGANG_IDX = [16, 46, 28, 58];               // 庚辰 庚戌 壬辰 壬戌 (4일주)
  const WONJIN_PAIRS = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];   // 子未 丑午 寅酉 卯申 辰亥 巳戌
  const GWIMUN_PAIRS = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];   // 子酉 丑午 寅未 卯申 辰亥 巳戌
  const YUKHAE_PAIRS = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];   // 子未 丑午 寅巳 卯辰 申亥 酉戌
  const PILLAR_ORDER = ['year', 'month', 'day', 'hour'];
  const PILLAR_KO = { year: '년지', month: '월지', day: '일지', hour: '시지' };
  const SINSAL_KIND = {
    charm:    { label: '매력·인복', icon: '🌸' },
    guardian: { label: '귀인·재능', icon: '🛡️' },
    move:     { label: '활동·변동', icon: '🐎' },
    caution:  { label: '주의·대비', icon: '⚠️' }
  };

  function isHarm(b1, b2) {
    return YUKHAE_PAIRS.some(function (p) { return (p[0] === b1 && p[1] === b2) || (p[0] === b2 && p[1] === b1); });
  }
  function branchHits(pillars, branch) {
    var keys = [];
    PILLAR_ORDER.forEach(function (k) { if (pillars[k] && pillars[k].branch === branch) keys.push(k); });
    return keys;
  }
  function keysLabel(keys) { return keys.map(function (k) { return PILLAR_KO[k]; }).join('·'); }
  function uniqSorted(arr) {
    var out = [];
    arr.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
    return out.sort(function (a, b) { return a - b; });
  }
  function uniqKeys(keys) {
    return uniqSorted(keys.map(function (k) { return PILLAR_ORDER.indexOf(k); })).map(function (i) { return PILLAR_ORDER[i]; });
  }

  // 년지·일지 기준 삼합 삼신살(도화·화개·역마) — 기준이 된 기둥 자신은 제외하고 다른 기둥에서 찾는다
  function samhapHits(pillars, targetTable) {
    var res = [];
    ['year', 'day'].forEach(function (srcKey) {
      var src = pillars[srcKey];
      if (!src) return;
      var target = targetTable[SAMHAP_GROUP[src.branch]];
      var keys = [];
      PILLAR_ORDER.forEach(function (k) {
        if (k === srcKey) return;
        if (pillars[k] && pillars[k].branch === target) keys.push(k);
      });
      if (keys.length) res.push({ source: srcKey, target: target, keys: keys });
    });
    return res;
  }

  // 사주 내 지지 쌍(서로 다른 두 기둥)에서 관계 조합 찾기 — 원진·귀문
  function pairHits(pillars, pairs) {
    var hits = [];
    for (var i = 0; i < PILLAR_ORDER.length; i++) {
      for (var j = i + 1; j < PILLAR_ORDER.length; j++) {
        var ka = PILLAR_ORDER[i], kb = PILLAR_ORDER[j];
        var a = pillars[ka], b = pillars[kb];
        if (!a || !b) continue;
        for (var p = 0; p < pairs.length; p++) {
          var x = pairs[p][0], y = pairs[p][1];
          if ((a.branch === x && b.branch === y) || (a.branch === y && b.branch === x)) {
            hits.push({ a: ka, b: kb, branches: [a.branch, b.branch] });
          }
        }
      }
    }
    return hits;
  }

  function analyzeSinsal(o) {
    var dayStem = o.dayStem, dayIdx = o.dayIdx, pillars = o.pillars, months = o.months, luck = o.luck;
    var dayBranch = pillars.day.branch;
    var items = [];
    var fallbackAvoid = luck.avoidMonths.slice();
    var yongTail = '용신 ' + luck.yongEl + '(' + luck.yongHanja + ') 보충 — ' + luck.color + ' 소품, 숫자 ' + luck.number + ', ' + luck.direction + ' 방향';

    function avoidByBranch(branch, fallback) {
      var out = [];
      months.forEach(function (m) { if (isClash(m.branch, branch) || isHarm(m.branch, branch)) out.push(m.month); });
      if (!out.length) months.forEach(function (m) { if (m.branch === branch) out.push(m.month); });
      if (!out.length) return (fallback || fallbackAvoid).slice();
      return uniqSorted(out).slice(0, 2);
    }
    function avoidByBranches(branches, fallback) {
      var out = [];
      months.forEach(function (m) {
        for (var i = 0; i < branches.length; i++) {
          if (m.branch === branches[i] || isClash(m.branch, branches[i])) { out.push(m.month); break; }
        }
      });
      if (!out.length) return (fallback || fallbackAvoid).slice();
      return uniqSorted(out).slice(0, 2);
    }
    function monthText(arr) { return arr.join('·') + '월'; }
    function add(item) {
      item.kindLabel = SINSAL_KIND[item.kind].label;
      item.icon = SINSAL_KIND[item.kind].icon;
      items.push(item);
    }

    // ── 도화살 (桃花煞) — 년지·일지 삼합 욕지 + 일간 목욕지 ──
    (function () {
      var hits = samhapHits(pillars, SINSAL_DOHWA);
      var mokBranch = MOKYOK_BRANCH[dayStem];
      var mokKeys = branchHits(pillars, mokBranch);
      if (!hits.length && !mokKeys.length) return;
      var whereParts = [], whyParts = [], allKeys = [], targets = [];
      hits.forEach(function (h) {
        whereParts.push(PILLAR_KO[h.source] + ' ' + BRANCHES_HANJA[pillars[h.source].branch] + ' 기준 → ' + keysLabel(h.keys) + ' ' + BRANCHES_HANJA[h.target]);
        whyParts.push(PILLAR_KO[h.source] + ' ' + BRANCHES[pillars[h.source].branch] + ' → 삼합 욕지 ' + BRANCHES[h.target]);
        h.keys.forEach(function (k) { allKeys.push(k); });
        targets.push(h.target);
      });
      if (mokKeys.length) {
        whereParts.push('일간 ' + STEMS_HANJA[dayStem] + ' 목욕지 ' + BRANCHES_HANJA[mokBranch] + ' → ' + keysLabel(mokKeys));
        whyParts.push('일간 ' + STEMS[dayStem] + '의 목욕지 ' + BRANCHES[mokBranch] + ' → ' + keysLabel(mokKeys));
        mokKeys.forEach(function (k) { allKeys.push(k); });
        targets.push(mokBranch);
      }
      allKeys = uniqKeys(allKeys);
      var tone = [];
      if (allKeys.indexOf('day') >= 0) tone.push('연애·배우자 인연');
      if (allKeys.indexOf('year') >= 0 || allKeys.indexOf('month') >= 0) tone.push('사회적 인기·대외 활동');
      if (allKeys.indexOf('hour') >= 0) tone.push('표현력·팬 인복');
      var avoid = avoidByBranches(targets, fallbackAvoid);
      add({
        id: 'dohwa', name: '도화살', hanja: '桃花煞', kind: 'charm', prio: 95,
        badge: '도화살 감지',
        where: whereParts.join(' · '),
        whereShort: keysLabel(allKeys),
        short: '사람을 끄는 매력과 인복의 별',
        why: '도화살은 삼합의 욕지(浴池)에 해당하는 자리로, 사람의 시선과 마음을 끄는 기운이에요. ' + whyParts.join(', ') + ' 구조에서 도화가 성립했어요. ' +
          (tone.length ? '이 기운은 ' + tone.join(', ') + '에서 특히 빛을 봅니다.' : ''),
        turn: '재능을 사람 앞에 보여 주는 일(SNS·영상·영업·상담·콘텐츠)에서 돈이 됩니다. 인연은 넓게 보되, 진지한 관계는 한 사람에게 집중할 때 결실이 커져요.',
        action: '사람이 모이는 밝은 조명 아래에서 내 얼굴과 목소리를 드러내 보세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '도화살이 ' + keysLabel(allKeys) + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에 이 기운이 특히 흔들려요.'
      });
    })();

    // ── 홍염살 (紅艶煞) — 일간 기준 ──
    (function () {
      var target = HONGYEOM_BRANCH[dayStem];
      var keys = branchHits(pillars, target);
      if (!keys.length) return;
      var avoid = avoidByBranch(target, fallbackAvoid);
      add({
        id: 'hongyeom', name: '홍염살', hanja: '紅艶煞', kind: 'charm', prio: 80,
        badge: '홍염살 감지',
        where: '일간 ' + STEMS_HANJA[dayStem] + ' → ' + keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        whereShort: keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        short: '은근히 번지는 매력의 별',
        why: '홍염살은 일간 ' + STEMS_HANJA[dayStem] + '(' + STEMS[dayStem] + ')이 ' + BRANCHES_HANJA[target] + '(' + BRANCHES[target] + ')을 만나 성립해요. 도화보다 안으로 번지는 매력으로, 가까운 사람이 먼저 끌리고 다시 찾게 되는 기운입니다.',
        turn: '단골·팬·되풀이되는 고객처럼 "다시 찾는 사람"을 돈으로 바꾸는 별이에요. 연인·배우자에게는 감정 표현을 아끼지 않을 때 관계가 깊어집니다.',
        action: '향·옷·말투처럼 감각적인 디테일 하나만 바꿔 보세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '홍염살이 ' + keysLabel(keys) + ' ' + BRANCHES[target] + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에 감정 기복을 조심하세요.'
      });
    })();

    // ── 화개살 (華蓋煞) — 삼합 묘지 ──
    (function () {
      var hits = samhapHits(pillars, SINSAL_HWAGAE);
      if (!hits.length) return;
      var whereParts = [], keysAll = [], targets = [];
      hits.forEach(function (h) {
        whereParts.push(PILLAR_KO[h.source] + ' ' + BRANCHES_HANJA[pillars[h.source].branch] + ' 기준 → ' + keysLabel(h.keys) + ' ' + BRANCHES_HANJA[h.target]);
        h.keys.forEach(function (k) { keysAll.push(k); });
        targets.push(h.target);
      });
      keysAll = uniqKeys(keysAll);
      var avoid = avoidByBranches(targets, fallbackAvoid);
      add({
        id: 'hwagae', name: '화개살', hanja: '華蓋煞', kind: 'charm', prio: 70,
        badge: '화개살 감지',
        where: whereParts.join(' · '),
        whereShort: keysLabel(keysAll),
        short: '예술·학문에 깊이 몰입하는 별',
        why: '화개살은 삼합의 묘지(墓支)에 해당하는 자리로, 예술·학문·영성에 깊이 몰입하는 별이에요. ' + whereParts.join(' · ') + ' 구조라 혼자만의 생각과 창작욕이 왕성합니다.',
        turn: '글·디자인·콘텐츠·강의처럼 "깊이"를 파는 일에서 돈이 됩니다. 혼자 있는 시간은 낭비가 아니라 재료를 모으는 시간이니, 결과물을 꼭 밖으로 꺼내 보세요.',
        action: '주 1회 조용한 기록 시간을 갖고, 그 결과를 사람들이 볼 수 있는 곳에 올리세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '화개살이 ' + keysLabel(keysAll) + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에 지나친 고립을 조심하세요.'
      });
    })();

    // ── 역마살 (驛馬煞) — 삼합 생지 ──
    (function () {
      var hits = samhapHits(pillars, SINSAL_YEOKMA);
      if (!hits.length) return;
      var whereParts = [], keysAll = [], targets = [];
      hits.forEach(function (h) {
        whereParts.push(PILLAR_KO[h.source] + ' ' + BRANCHES_HANJA[pillars[h.source].branch] + ' 기준 → ' + keysLabel(h.keys) + ' ' + BRANCHES_HANJA[h.target]);
        h.keys.forEach(function (k) { keysAll.push(k); });
        targets.push(h.target);
      });
      keysAll = uniqKeys(keysAll);
      var avoid = avoidByBranches(targets, fallbackAvoid);
      add({
        id: 'yeokma', name: '역마살', hanja: '驛馬煞', kind: 'move', prio: 78,
        badge: '역마살 감지',
        where: whereParts.join(' · '),
        whereShort: keysLabel(keysAll),
        short: '움직일수록 기회가 열리는 별',
        why: '역마살은 삼합의 생지(生支)에 해당하는 자리로, 가만히 있으면 답답하고 움직일수록 기회가 열리는 기운이에요. ' + whereParts.join(' · ') + ' 구조가 이동·활동의 별을 만듭니다.',
        turn: '이동·출장·해외·온라인 판매처럼 "자리를 옮기는" 일에서 돈이 됩니다. 인연도 여행·모임·타지에서 시작될 때 가능성이 커져요.',
        action: '월 1회라도 낯선 동네·타지·온라인 시장에 발을 담가 보세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '역마살이 ' + keysLabel(keysAll) + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 무리한 이동·일정 과다를 조심하세요.'
      });
    })();

    // ── 천을귀인 (天乙貴人) — 일간 기준 ──
    (function () {
      var targets = CHEONEUL_BRANCH[dayStem];
      var hitKeys = [];
      targets.forEach(function (b) { branchHits(pillars, b).forEach(function (k) { hitKeys.push(k); }); });
      if (!hitKeys.length) return;
      hitKeys = uniqKeys(hitKeys);
      var hitBranches = hitKeys.map(function (k) { return pillars[k].branch; });
      var avoid = avoidByBranches(hitBranches, fallbackAvoid);
      add({
        id: 'cheoneul', name: '천을귀인', hanja: '天乙貴人', kind: 'guardian', prio: 96,
        badge: '천을귀인 감지',
        where: '일간 ' + STEMS_HANJA[dayStem] + ' → ' + keysLabel(hitKeys) + ' ' + hitBranches.map(function (b) { return BRANCHES_HANJA[b]; }).join('·'),
        whereShort: keysLabel(hitKeys) + ' ' + hitBranches.map(function (b) { return BRANCHES_HANJA[b]; }).join('·'),
        short: '막힐 때 손을 내미는 최고의 귀인',
        why: '천을귀인은 일간 ' + STEMS_HANJA[dayStem] + '(' + STEMS[dayStem] + ')의 귀인 자리인 ' + targets.map(function (b) { return BRANCHES_HANJA[b]; }).join('·') + '이 ' + keysLabel(hitKeys) + '에서 발견된 사주 최고의 길성이에요. 막힐 때 윗사람·조직·제도가 손을 내미는 기운입니다.',
        turn: '도움을 요청하는 것을 부끄러워하지 않을 때 귀인이 돈이 됩니다. 멘토·상사·고객사 담당자와의 인연을 오래 관리하고, 소개를 받으면 바로 감사를 전하세요.',
        action: '고민이 생기면 혼자 끙끙대지 말고 윗사람이나 전문가에게 먼저 조언을 구하세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '천을귀인이 ' + keysLabel(hitKeys) + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 귀인과의 연결을 특히 챙기세요.'
      });
    })();

    // ── 문창귀인 (文昌貴人) — 일간 기준 ──
    (function () {
      var target = MUNCHANG_BRANCH[dayStem];
      var keys = branchHits(pillars, target);
      if (!keys.length) return;
      var avoid = avoidByBranch(target, fallbackAvoid);
      add({
        id: 'munchang', name: '문창귀인', hanja: '文昌貴人', kind: 'guardian', prio: 82,
        badge: '문창귀인 감지',
        where: '일간 ' + STEMS_HANJA[dayStem] + ' → ' + keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        whereShort: keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        short: '글·시험·기획에서 빛나는 재능',
        why: '문창귀인은 일간 ' + STEMS_HANJA[dayStem] + ' 기준 ' + BRANCHES_HANJA[target] + '에서 성립해요. 글·시험·기획에서 빛나는 재능의 별로, 머리로 이해한 것을 말과 글로 풀어내는 힘이 뛰어납니다.',
        turn: '전자책·블로그·강의·제안서처럼 "글을 결과물로 파는" 일에서 돈이 됩니다. 배운 것을 정리해 올리면 그 자체가 포트폴리오가 돼요.',
        action: '올해 쓴 글 중 하나는 반드시 판매용 결과물(전자책·강의 자료·제안서)로 마무리하세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '문창귀인이 ' + keysLabel(keys) + ' ' + BRANCHES[target] + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 글·시험의 마무리를 더 신경 쓰세요.'
      });
    })();

    // ── 학당귀인 (學堂貴人) — 일간 장생지 ──
    (function () {
      var target = HAKDANG_BRANCH[dayStem];
      var keys = branchHits(pillars, target);
      if (!keys.length) return;
      var avoid = avoidByBranch(target, fallbackAvoid);
      add({
        id: 'hakdang', name: '학당귀인', hanja: '學堂貴人', kind: 'guardian', prio: 72,
        badge: '학당귀인 감지',
        where: '일간 ' + STEMS_HANJA[dayStem] + ' → ' + keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        whereShort: keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        short: '배움의 그릇이 큰 별',
        why: '학당귀인은 일간 ' + STEMS_HANJA[dayStem] + '의 장생지 ' + BRANCHES_HANJA[target] + '에서 성립해요. 배움의 그릇이 크고 꾸준히 공부할수록 실력이 쌓이는 기운입니다.',
        turn: '자격증·공부·전문 강의처럼 배운 것을 돈으로 바꾸는 일이 잘 맞습니다. 학원·스터디·온라인 강의에서 만난 사람이 다음 기회를 줍니다.',
        action: '올해 안에 자격·강의·스터디 중 하나를 끝까지 마쳐 보세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '학당귀인이 ' + keysLabel(keys) + ' ' + BRANCHES[target] + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 공부 흐름이 끊기지 않게 챙기세요.'
      });
    })();

    // ── 백호대살 (白虎大煞) — 7일주 ──
    (function () {
      if (BAEKHO_IDX.indexOf(dayIdx) < 0) return;
      var dg = STEMS_HANJA[dayStem] + BRANCHES_HANJA[dayBranch];
      var dayG = STEMS[dayStem] + BRANCHES[dayBranch];
      var avoid = avoidByBranch(dayBranch, fallbackAvoid);
      add({
        id: 'baekho', name: '백호대살', hanja: '白虎大煞', kind: 'caution', prio: 85,
        badge: '백호대살 감지',
        where: '일주 ' + dg + '(' + dayG + '日)',
        whereShort: '일주 ' + dg,
        short: '강한 기운 — 잘 쓰면 카리스마',
        why: '일주가 ' + dg + '(' + dayG + '日)로 백호대살 7일주(甲辰·乙未·丙戌·丁丑·戊辰·壬戌·癸丑) 중 하나에 해당합니다. 기운이 매우 강해 카리스마·결단력으로 쓰면 큰 성취를 내지만, 급한 성질·과로·부주의로 나타나면 몸과 주변 관계가 먼저 지칩니다.',
        turn: '강한 기운을 "사람을 지키는 책임"으로 돌리면 리더·전문직·운동·현장 일에서 돈이 됩니다. 무리한 한 방보다 단단한 루틴이 재물을 지켜요.',
        action: '올해는 수술·큰 부딪힘·과로를 피하고, 일정표에 휴식과 검진을 먼저 넣어 두세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '백호대살이 일주 ' + dg + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 과로와 충돌을 특히 조심하세요.'
      });
    })();

    // ── 괴강살 (魁罡煞) — 4일주 ──
    (function () {
      if (GOEGANG_IDX.indexOf(dayIdx) < 0) return;
      var dg = STEMS_HANJA[dayStem] + BRANCHES_HANJA[dayBranch];
      var dayG = STEMS[dayStem] + BRANCHES[dayBranch];
      var avoid = avoidByBranch(dayBranch, fallbackAvoid);
      add({
        id: 'goegang', name: '괴강살', hanja: '魁罡煞', kind: 'caution', prio: 80,
        badge: '괴강살 감지',
        where: '일주 ' + dg + '(' + dayG + '日)',
        whereShort: '일주 ' + dg,
        short: '우두머리의 별 — 밀고 나가는 힘',
        why: '일주가 ' + dg + '로 괴강살 4일주(庚辰·庚戌·壬辰·壬戌) 중 하나입니다. 우두머리의 별로 의리와 추진력이 강하고, 한번 정한 것은 끝까지 밀고 나가는 기운이에요.',
        turn: '내 판단을 그대로 밀 수 있는 사업·리더 역할에서 돈이 됩니다. 다만 사람에게 강요하지 않고 이유를 설명할 때 함께 따르는 사람이 생겨요.',
        action: '중요한 협상 전날에는 상대의 말을 한 번 더 듣고, 결정은 24시간 묵혀 두는 습관을 들이세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '괴강살이 일주 ' + dg + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 독단적 결정을 피하세요.'
      });
    })();

    // ── 양인살 (羊刃煞) — 양간 기준 ──
    (function () {
      var target = YANGIN_BRANCH[dayStem];
      if (target < 0) return;
      var keys = branchHits(pillars, target);
      if (!keys.length) return;
      var avoid = avoidByBranch(target, fallbackAvoid);
      add({
        id: 'yangin', name: '양인살', hanja: '羊刃煞', kind: 'caution', prio: 75,
        badge: '양인살 감지',
        where: '일간 ' + STEMS_HANJA[dayStem] + ' → ' + keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        whereShort: keysLabel(keys) + ' ' + BRANCHES_HANJA[target],
        short: '칼날 같은 추진력과 경쟁심',
        why: '양인살은 일간 ' + STEMS_HANJA[dayStem] + '(' + STEMS[dayStem] + ')의 양인 자리인 ' + BRANCHES_HANJA[target] + '이 ' + keysLabel(keys) + '에서 발견된 것입니다. 칼날 같은 추진력과 경쟁심이 강한 별이에요.',
        turn: '실력 경쟁·자격·영업처럼 "날을 세워야 하는" 무대에서 돈이 됩니다. 화가 날 때 바로 말하지 말고 숫자와 기록으로 증명하세요.',
        action: '교통·계약·큰 결정처럼 다칠 수 있는 자리에서는 한 박자 쉬어 가세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '양인살이 ' + keysLabel(keys) + ' ' + BRANCHES[target] + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 감정적 대응을 조심하세요.'
      });
    })();

    // ── 원진살 (怨嗔煞) — 사주 내 지지 조합 ──
    (function () {
      var hits = pairHits(pillars, WONJIN_PAIRS);
      if (!hits.length) return;
      var whereParts = [], branches = [];
      hits.forEach(function (h) {
        whereParts.push(PILLAR_KO[h.a] + ' ' + BRANCHES[h.branches[0]] + ' ↔ ' + PILLAR_KO[h.b] + ' ' + BRANCHES[h.branches[1]]);
        branches.push(h.branches[0], h.branches[1]);
      });
      var avoid = avoidByBranches(branches, fallbackAvoid);
      add({
        id: 'wonjin', name: '원진살', hanja: '怨嗔煞', kind: 'caution', prio: 68,
        badge: '원진살 감지',
        where: whereParts.join(' / '),
        whereShort: whereParts[0],
        short: '가까울수록 서운함이 쌓이는 별',
        why: '원진살은 ' + whereParts.join(' / ') + ' 조합에서 성립해요. 가까운 사이일수록 이유 없이 서운함과 미움이 쌓이기 쉬운 관계의 별입니다.',
        turn: '관계의 예민함을 공감 능력으로 바꾸면 상담·고객 응대·갈등 조정에서 강점이 됩니다. 돈거래와 감정은 분리해서 장부에 남기세요.',
        action: '서운한 일은 그날 말로 풀고, 중요한 약속·돈은 반드시 글로 남기세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '원진살이 ' + whereParts[0] + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 가까운 사람과의 오해를 조심하세요.'
      });
    })();

    // ── 귀문관살 (鬼門關煞) — 사주 내 지지 조합 ──
    (function () {
      var hits = pairHits(pillars, GWIMUN_PAIRS);
      if (!hits.length) return;
      var whereParts = [], branches = [];
      hits.forEach(function (h) {
        whereParts.push(PILLAR_KO[h.a] + ' ' + BRANCHES[h.branches[0]] + ' ↔ ' + PILLAR_KO[h.b] + ' ' + BRANCHES[h.branches[1]]);
        branches.push(h.branches[0], h.branches[1]);
      });
      var avoid = avoidByBranches(branches, fallbackAvoid);
      add({
        id: 'gwimun', name: '귀문관살', hanja: '鬼門關煞', kind: 'caution', prio: 66,
        badge: '귀문관살 감지',
        where: whereParts.join(' / '),
        whereShort: whereParts[0],
        short: '직감과 예민함이 함께 오는 별',
        why: '귀문관살은 ' + whereParts.join(' / ') + ' 조합에서 성립해요. 직감·집중력·영감이 뛰어난 대신 예민함과 생각 과다가 오기 쉬운 기운입니다.',
        turn: '직관을 기획·상담·예술·심리 분야에서 돈으로 바꾸세요. 밤에 복잡한 이야기를 나누기보다 중요한 결정은 아침에 다시 확인하면 실수를 줄입니다.',
        action: '잠들기 1시간 전에는 화면을 끄고, 생각이 꼬이면 종이에 적어 내려 놓으세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '귀문관살이 ' + whereParts[0] + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 밤의 걱정과 예민함을 조심하세요.'
      });
    })();

    // ── 공망 (空亡) — 일주 순중 공망 ──
    (function () {
      var xunStart = Math.floor(dayIdx / 10) * 10;
      var xunBranch = xunStart % 12;
      var gm = [mod(xunBranch + 10, 12), mod(xunBranch + 11, 12)];
      var keys = [];
      ['year', 'month', 'hour'].forEach(function (k) {
        if (pillars[k] && gm.indexOf(pillars[k].branch) >= 0) keys.push(k);
      });
      if (!keys.length) return;
      var dg = STEMS_HANJA[dayStem] + BRANCHES_HANJA[dayBranch];
      var avoid = avoidByBranches(gm, fallbackAvoid);
      add({
        id: 'gongmang', name: '공망', hanja: '空亡', kind: 'caution', prio: 60,
        badge: '공망 감지',
        where: keysLabel(keys) + ' ' + keys.map(function (k) { return BRANCHES_HANJA[pillars[k].branch]; }).join('·') + ' (' + dg + '일 순중 공망 ' + BRANCHES_HANJA[gm[0]] + '·' + BRANCHES_HANJA[gm[1]] + ')',
        whereShort: keysLabel(keys),
        short: '비어 있는 자리 — 유연하게 써야',
        why: '공망은 일주 ' + dg + '의 순(旬)에서 ' + BRANCHES_HANJA[gm[0]] + '·' + BRANCHES_HANJA[gm[1]] + ' 두 글자가 비어 있는 자리예요. ' + keysLabel(keys) + '에 공망이 걸려 그 자리의 기운은 크게 기대기보다 유연하게 쓰는 편이 좋습니다.',
        turn: '공망은 "빈 그릇"이라 현실적인 계획과 비상금·보험 같은 장치를 함께 두면 오히려 유연하게 움직일 수 있어요. 그 자리의 약속은 한 번 더 확인하세요.',
        action: '공망 자리에 중요한 약속을 몰지 말고 한 달 앞당겨 준비하세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '공망이 ' + keysLabel(keys) + '에서 감지됐어요 — 2027년 ' + monthText(avoid) + '에는 그 자리의 일정을 한 번 더 확인하세요.'
      });
    })();

    // ── 2027 정미년(丁未 · 지지 未=7) 세운 관계 ──
    (function () {
      var keys = branchHits(pillars, 1); // 丑未충
      if (!keys.length) return;
      var avoidMonths = avoidByBranches([7], fallbackAvoid);
      add({
        id: 'seun_chung', name: '2027 丑未충', hanja: '丑未沖', kind: 'caution', prio: 88,
        badge: '2027 丑未충 주의',
        where: '세운 未 ↔ ' + keysLabel(keys) + ' 丑',
        whereShort: keysLabel(keys) + ' 丑',
        short: '멈춰 있던 자리가 움직이는 충',
        why: '2027 정미년의 지지 未가 내 사주의 ' + keysLabel(keys) + ' 丑과 정반대에서 부딪히는 충(沖)입니다. 충은 나쁜 일이라기보다 멈춰 있던 자리가 움직이는 신호예요.',
        turn: '이사·이직·부서 이동처럼 주도적인 변화로 받아들이면 기회가 됩니다. 자리·계약을 새로 정할 때는 서류를 두 번 확인하세요.',
        action: '큰 계약·이사 날짜는 ' + monthText(avoidMonths) + '을 피해 잡고, ' + yongTail + '.',
        avoidMonths: avoidMonths,
        hook: '2027년 未가 ' + keysLabel(keys) + ' 丑과 충(丑未충)을 이뤄요 — ' + monthText(avoidMonths) + '에 변동이 몰리기 쉬워요.'
      });
    })();
    (function () {
      var keys = branchHits(pillars, 10); // 戌未형
      if (!keys.length) return;
      var samhyeong = branchHits(pillars, 1).length > 0;
      var avoidMonths = avoidByBranches([10, 7], fallbackAvoid);
      add({
        id: 'seun_hyeong', name: '2027 戌未형', hanja: '戌未刑', kind: 'caution', prio: 84,
        badge: '2027 戌未형 주의',
        where: '세운 未 ↔ ' + keysLabel(keys) + ' 戌' + (samhyeong ? ' (丑戌未 삼형 완성)' : ''),
        whereShort: keysLabel(keys) + ' 戌',
        short: '법·문서를 날카롭게 정리하는 형',
        why: '2027 未가 내 사주의 ' + keysLabel(keys) + ' 戌과 형(刑)을 이룹니다.' + (samhyeong ? ' 게다가 사주에 丑도 있어 丑戌未 삼형(三刑)이 완성됩니다.' : '') + ' 형은 법·서류·수술처럼 날카롭게 정리하는 자리라, 문서와 말을 조심하면 오히려 재산을 지키는 결과가 됩니다.',
        turn: '계약·자격·세금·보험 정리를 미리 해 두면 손실을 막고 신뢰를 얻습니다. 감정적인 말다툼은 기록으로 대신하세요.',
        action: '계약·세금·보험·등기 서류를 연초에 한 번 전수 점검하고, ' + yongTail + '.',
        avoidMonths: avoidMonths,
        hook: '2027년 未가 ' + keysLabel(keys) + ' 戌과 형(戌未형)을 이뤄요' + (samhyeong ? ' — 丑戌未 삼형까지 완성돼요' : '') + ' — ' + monthText(avoidMonths) + '에 서류·말실수를 조심하세요.'
      });
    })();
    (function () {
      var keys = branchHits(pillars, 10); // 未戌파
      if (!keys.length) return;
      var avoidMonths = avoidByBranches([10, 7], fallbackAvoid);
      add({
        id: 'seun_pa', name: '2027 未戌파', hanja: '未戌破', kind: 'caution', prio: 76,
        badge: '2027 未戌파 주의',
        where: '세운 未 ↔ ' + keysLabel(keys) + ' 戌',
        whereShort: keysLabel(keys) + ' 戌',
        short: '약속이 마무리 단계에서 흔들리는 파',
        why: '2027 未가 내 사주의 ' + keysLabel(keys) + ' 戌과 미술파(未戌破)를 이룹니다. 육파(六破) 중 未는 戌과 파가 되는 자리로, 이미 맺은 일이 마무리 단계에서 살짝 틀어지지 않게 세부 조건을 다시 확인해야 하는 기운이에요.',
        turn: '동업·공동명의·미수금처럼 "함께 맺은 것"을 정리하면 재물이 새는 구멍을 막을 수 있어요.',
        action: '구두 약속은 문자·계약서로 남기고, 일정은 한 번 더 여유 있게 잡으세요. ' + yongTail + '.',
        avoidMonths: avoidMonths,
        hook: '2027년 未가 ' + keysLabel(keys) + ' 戌과 파(未戌파)를 이뤄요 — ' + monthText(avoidMonths) + '에는 약속과 서류를 한 번 더 확인하세요.'
      });
    })();
    (function () {
      var keys = branchHits(pillars, 0); // 子未해
      if (!keys.length) return;
      var avoidMonths = avoidByBranches([7], fallbackAvoid);
      add({
        id: 'seun_hae', name: '2027 子未해', hanja: '子未害', kind: 'caution', prio: 80,
        badge: '2027 子未해 주의',
        where: '세운 未 ↔ ' + keysLabel(keys) + ' 子',
        whereShort: keysLabel(keys) + ' 子',
        short: '가까운 사이 서운함이 쌓이는 해',
        why: '2027 未가 내 사주의 ' + keysLabel(keys) + ' 子와 해(害)를 이루고, 子未는 원진(怨嗔)이기도 합니다. 가까운 사람과의 오해·서운함이 쌓이기 쉬운 해예요.',
        turn: '관계의 피로를 줄이면 일에 쓸 에너지가 커집니다. 감정 소비가 큰 관계는 거리를 두고, 고마움은 말로 자주 표현하세요.',
        action: '중요한 부탁은 문자로 남기고, 서운한 일은 그날 말로 풀어 두세요. ' + yongTail + '.',
        avoidMonths: avoidMonths,
        hook: '2027년 未가 ' + keysLabel(keys) + ' 子와 해·원진(子未害)을 이뤄요 — ' + monthText(avoidMonths) + '에 감정 소모를 조심하세요.'
      });
    })();
    (function () {
      var yb = pillars.year.branch;
      if ([11, 3, 7].indexOf(yb) < 0) return; // 亥·卯·未 띠 = 2027 날삼재
      var avoidMonths = avoidByBranches([7], fallbackAvoid);
      add({
        id: 'samjae', name: '2027 날삼재', hanja: '三災', kind: 'caution', prio: 86,
        badge: '2027 날삼재 (띠)',
        where: '띠 ' + BRANCHES_HANJA[yb] + '(' + BRANCHES[yb] + '띠) · 2025 들삼재 → 2026 눌삼재 → 2027 날삼재',
        whereShort: BRANCHES[yb] + '띠',
        short: '삼재가 빠져나가는 마지막 해',
        why: '띠가 ' + BRANCHES_HANJA[yb] + '(' + BRANCHES[yb] + '띠)로 2027 정미년은 삼재의 마지막 해인 날삼재입니다. 2025 들삼재 → 2026 눌삼재 → 2027 날삼재로 삼재가 빠져나가는 해라, 새 일을 크게 벌이기보다 정리와 마무리에 힘을 주면 좋아요.',
        turn: '3년 동안 미뤄 둔 일을 정리하고 무리한 확장·보증·큰 지출을 줄이면 삼재의 기운을 오히려 내실로 바꿀 수 있어요. 2028년부터는 새 출발의 기운이 열립니다.',
        action: '큰 투자·보증은 한 해 미루고 내실·건강·가족에 집중하세요. ' + yongTail + '.',
        avoidMonths: avoidMonths,
        hook: BRANCHES[yb] + '띠는 2027년이 날삼재예요 — ' + monthText(avoidMonths) + '에 무리한 확장을 조심하세요.'
      });
    })();
    // 2027 길한 세운 관계: 午未 육합
    (function () {
      var keys = branchHits(pillars, 6);
      if (!keys.length) return;
      var avoid = avoidByBranch(6, fallbackAvoid);
      add({
        id: 'seun_yukhap', name: '2027 午未합', hanja: '午未合', kind: 'guardian', prio: 90,
        badge: '2027 午未 육합',
        where: '세운 未 ↔ ' + keysLabel(keys) + ' 午',
        whereShort: keysLabel(keys) + ' 午',
        short: '한 해의 기운이 손을 맞잡는 육합',
        why: '2027 未가 내 사주의 ' + keysLabel(keys) + ' 午와 육합(午未合)을 이룹니다. 한 해의 기운이 나에게 손을 맞잡는 길한 합이에요.',
        turn: '"함께" 하는 일에서 기회가 들어옵니다. 동업·결혼·계약·협업 제안이 오면 열린 마음으로 검토하고, 알고 지내던 사람에게 먼저 연락해 보세요.',
        action: '올해 인연을 맺고 싶은 사람에게 먼저 밥 한 번 청해 보세요. ' + yongTail + '.',
        avoidMonths: avoid,
        hook: '2027년 未가 ' + keysLabel(keys) + ' 午와 육합(午未합)을 이뤄요 — 사람을 통한 기회가 들어오는 해예요.'
      });
    })();

    items.sort(function (a, b) { return b.prio - a.prio; });
    var good = items.filter(function (x) { return x.kind !== 'caution'; });
    var caution = items.filter(function (x) { return x.kind === 'caution'; });
    var topHook = items.length
      ? (items[0].name + ' 등 특수 기운 ' + items.length + '개가 감지됐어요. ' + (caution.length ? '이 중 ' + caution.length + '개는 2027년에 미리 대비할 액운이에요.' : '올해는 귀인·매력 기운이 중심이에요.'))
      : '이 사주에서는 특별한 신살이 두드러지지 않아 기본 흐름이 중심이에요.';
    return {
      total: items.length,
      goodCount: good.length,
      cautionCount: caution.length,
      good: good,
      caution: caution,
      items: items,
      topHook: topHook
    };
  }

  /* ───────────────────────── 메인 compute ───────────────────────── */

  /**
   * @param {object} input
   *   name      : string (선택)
   *   gender    : 'm' | 'f'
   *   calendar  : 'solar' | 'lunar'
   *   y, m, d   : 생년월일 숫자
   *   leap      : 음력 윤달 여부 (boolean)
   *   hourValue : 0~23 정수(시진 대표 시각) 또는 null(모름)
   */
  function compute(input) {
    const name = (input.name || '').trim();
    const gender = input.gender === 'f' ? 'f' : 'm';
    const calendar = input.calendar === 'lunar' ? 'lunar' : 'solar';
    let sy = input.y, sm = input.m, sd = input.d;
    let lunar = null;

    if (calendar === 'lunar') {
      const conv = lunarToSolar(input.y, input.m, input.d, !!input.leap);
      if (!conv) return { ok: false, error: '음력 날짜를 변환할 수 없어요. 날짜 범위(1900~2100년)와 윤달 여부를 확인해 주세요.' };
      sy = conv.y; sm = conv.m; sd = conv.d;
    }
    if (sy < 1900 || sy > 2100) return { ok: false, error: '생년월일은 1900년부터 2100년 사이만 지원합니다.' };
    lunar = solarToLunar(sy, sm, sd);

    const hourValue = (input.hourValue == null || input.hourValue === '') ? null : Number(input.hourValue);
    const hasHour = hourValue != null && !isNaN(hourValue);

    // 일주: 야자시(23시)면 다음 날 일주 적용 (조자시설)
    const baseJDN = ymdToJDN(sy, sm, sd);
    const dayJDN = (hasHour && hourValue === 23) ? baseJDN + 1 : baseJDN;
    const dayIdx = dayGanjiIndexByJDN(dayJDN);
    const dayStem = dayIdx % 10, dayBranch = dayIdx % 12;

    // 시각을 모르면 정오(12시) 기준으로 연·월주를 계산
    const hourAs = hasHour ? hourValue : 12;
    const minute = hasHour ? Math.max(0, Math.min(59, parseInt(input.minute || 0, 10) || 0)) : 0;

    const yp = yearPillarOf(sy, sm, sd, hourAs, minute);
    const mp = monthPillarOf(sy, sm, sd, hourAs, minute, yp.stem);
    const pillars = {
      year: { stem: yp.stem, branch: yp.branch, ganji: ganjiName(yp.stem, yp.branch) },
      month: { stem: mp.stem, branch: mp.branch, ganji: ganjiName(mp.stem, mp.branch) },
      day: { stem: dayStem, branch: dayBranch, ganji: ganjiName(dayStem, dayBranch) },
      hour: null
    };
    if (hasHour) {
      const hp = hourPillarOf(dayStem, hourValue);
      pillars.hour = { stem: hp.stem, branch: hp.branch, ganji: ganjiName(hp.stem, hp.branch) };
    }

    // 오행 단순 개수 (천간 4 + 지지 4)
    const counts = [0, 0, 0, 0, 0];
    const chars = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      const p = pillars[k];
      if (!p) return;
      counts[STEM_EL[p.stem]]++;
      counts[BRANCH_EL[p.branch]]++;
      chars.push({ pillar: k, stem: p.stem, branch: p.branch });
    });
    const nChars = hasHour ? 8 : 6;
    const simplePct = counts.map(function (c) { return Math.round(c / nChars * 1000) / 10; });

    // 십신 (천간·지지 정기)
    const tenGods = {
      yearStem: tenGodOf(dayStem, pillars.year.stem),
      monthStem: tenGodOf(dayStem, pillars.month.stem),
      hourStem: pillars.hour ? tenGodOf(dayStem, pillars.hour.stem) : null,
      yearBranch: tenGodOf(dayStem, mainHiddenStem(pillars.year.branch)),
      monthBranch: tenGodOf(dayStem, mainHiddenStem(pillars.month.branch)),
      dayBranch: tenGodOf(dayStem, mainHiddenStem(pillars.day.branch)),
      hourBranch: pillars.hour ? tenGodOf(dayStem, mainHiddenStem(pillars.hour.branch)) : null
    };
    // 십신 분포 (천간 3 + 지지 3~4 기준 — 일간 제외)
    const godCount = {};
    ['yearStem', 'monthStem', 'hourStem', 'yearBranch', 'monthBranch', 'dayBranch', 'hourBranch'].forEach(function (k) {
      if (tenGods[k]) godCount[tenGods[k]] = (godCount[tenGods[k]] || 0) + 1;
    });

    const an = analyze(dayStem, pillars);
    const ys = decideYongsin(dayStem, an);
    const dm = DAY_MASTER[dayStem];

    // 2027 정미년
    const y2027 = 2027;
    const p2027 = { stem: 3, branch: 7 }; // 丁未
    const god2027Stem = tenGodOf(dayStem, p2027.stem);
    const god2027Branch = tenGodOf(dayStem, mainHiddenStem(p2027.branch));
    const el2027Stem = STEM_EL[p2027.stem], el2027Branch = STEM_EL[mainHiddenStem(p2027.branch)];
    const yearRoleGood = (ys.roles[el2027Stem] === '용신' || ys.roles[el2027Stem] === '희신' || ys.roles[el2027Branch] === '용신' || ys.roles[el2027Branch] === '희신');
    const yearRoleBad = (ys.roles[el2027Stem] === '기신' || ys.roles[el2027Branch] === '기신');

    const k1 = TEN_GOD_INFO[god2027Stem].kw;
    const k2 = TEN_GOD_INFO[god2027Branch].kw;
    const k3 = yearRoleGood ? '순풍' : (yearRoleBad ? '내실' : '균형');
    const k3Desc = yearRoleGood
      ? '2027년의 화·토 기운이 사주의 부족한 부분을 채워 주어 흐름이 순조로워요.'
      : yearRoleBad
        ? '2027년의 기운이 다소 부담으로 다가오니 욕심을 줄이고 내실을 다지는 편이 좋아요.'
        : '2027년의 기운이 무난하게 흐르니 균형을 지키는 것이 최고의 전략이에요.';

    const keywords = [
      { kw: k1, desc: TEN_GOD_INFO[god2027Stem].short },
      { kw: k2, desc: TEN_GOD_INFO[god2027Branch].short },
      { kw: k3, desc: k3Desc }
    ];

    const summary = '2027 정미년(丁未年)은 천간에 ' + STEMS_HANJA[p2027.stem] + '(' + STEMS[p2027.stem] + '화), 지지에 ' + BRANCHES_HANJA[p2027.branch] + '(' + BRANCHES[p2027.branch] + '토)가 들어오는 해입니다. ' +
      (name ? name + '님' : '일간') + ' 기준으로 ' + god2027Stem + '(' + k1 + ')과 ' + god2027Branch + '(' + k2 + ')의 기운이 함께 옵니다. ' + k3Desc;

    const months = monthlyFortunes(dayStem, dayBranch, an, ys, y2027);
    const sortedByScore = months.slice().sort(function (a, b) { return b.score - a.score; });
    const luckyMonths = [sortedByScore[0].month, sortedByScore[1].month].sort(function (a, b) { return a - b; });
    const avoidMonths = [sortedByScore[10].month, sortedByScore[11].month].sort(function (a, b) { return a - b; });

    const areas = areaFortunes(dayStem, gender, an, ys);

    const luck = {
      yong: ys.yong, hee: ys.hee, gi: ys.gi, gu: ys.gu,
      yongEl: EL_NAMES[ys.yong], yongHanja: EL_HANJA[ys.yong], yongColor: EL_COLORS[ys.yong],
      color: EL_LUCK[ys.yong].color, colorHex: EL_LUCK[ys.yong].hex, colorHex2: EL_LUCK[ys.yong].hex2,
      number: EL_LUCK[ys.yong].number,
      direction: EL_LUCK[ys.yong].direction,
      place: EL_LUCK[ys.yong].place,
      item: EL_LUCK[ys.yong].item,
      luckyMonths: luckyMonths,
      avoidMonths: avoidMonths,
      yongRole: ys.roles.map(function (r, i) { return { el: EL_NAMES[i], hanja: EL_HANJA[i], role: r }; })
    };

    const prescription = '2027년의 열쇠는 ' + EL_NAMES[ys.yong] + '(' + EL_HANJA[ys.yong] + ')입니다. ' + EL_LUCK[ys.yong].color + ' 계열의 색과 숫자 ' + EL_LUCK[ys.yong].number + ', ' + EL_LUCK[ys.yong].direction + ' 방향을 일상에 곁들이세요. 행운의 달은 ' + luckyMonths.join('월·') + '월, 신중해야 할 달은 ' + avoidMonths.join('월·') + '월입니다.';

    const sinsal = analyzeSinsal({ dayStem: dayStem, dayIdx: dayIdx, pillars: pillars, months: months, luck: luck });

    const solarWeekday = WEEKDAYS[new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay()];

    return {
      ok: true,
      name: name,
      gender: gender,
      calendar: calendar,
      solar: { y: sy, m: sm, d: sd, weekday: solarWeekday },
      lunar: lunar,
      input: { y: input.y, m: input.m, d: input.d, leap: !!input.leap },
      hasHour: hasHour,
      hourValue: hasHour ? hourValue : null,
      hourLabel: hasHour ? (hourValue === 23 ? HOUR_LABELS[12] : HOUR_LABELS[hourBranchIndex(hourValue)]) : '시간 모름 (시주 제외)',
      pillars: pillars,
      tenGods: tenGods,
      godCount: godCount,
      hidden: {
        year: HIDDEN[pillars.year.branch], month: HIDDEN[pillars.month.branch],
        day: HIDDEN[pillars.day.branch], hour: pillars.hour ? HIDDEN[pillars.hour.branch] : null
      },
      dayMaster: {
        stem: dayStem, name: STEMS[dayStem], hanja: STEMS_HANJA[dayStem],
        elem: EL_NAMES[STEM_EL[dayStem]], elemHanja: EL_HANJA[STEM_EL[dayStem]],
        yinYang: dayStem % 2 === 0 ? '양' : '음',
        title: dm.title, desc: dm.desc, good: dm.good, caution: dm.caution
      },
      elements: { counts: counts, simplePct: simplePct, weightPct: an.elPct },
      strength: { label: an.label, support: an.support, deukryeong: an.deukryeong },
      yongsin: ys,
      terms: {
        ipchun: getTermKST(sy, 1),
        monthTerm: mp.term
      },
      free: { keywords: keywords, summary: summary },
      sinsal: sinsal,
      paid: { months: months, areas: areas, luck: luck, prescription: prescription }
    };
  }

  root.SajuEngine = {
    STEMS: STEMS, STEMS_HANJA: STEMS_HANJA, BRANCHES: BRANCHES, BRANCHES_HANJA: BRANCHES_HANJA,
    STEM_EL: STEM_EL, BRANCH_EL: BRANCH_EL, EL_NAMES: EL_NAMES, EL_HANJA: EL_HANJA, EL_COLORS: EL_COLORS, EL_SOFT: EL_SOFT,
    HIDDEN: HIDDEN, TERM_NAMES: TERM_NAMES, HOUR_LABELS: HOUR_LABELS, DAY_MASTER: DAY_MASTER,
    TEN_GOD_INFO: TEN_GOD_INFO, EL_LUCK: EL_LUCK, EL_BALANCE: EL_BALANCE, EL_BODY: EL_BODY,
    SINSAL_KIND: SINSAL_KIND, isHarm: isHarm, samhapHits: samhapHits,
    ymdToJDN: ymdToJDN, jdnToYMD: jdnToYMD, dayGanjiIndex: dayGanjiIndex, dayGanjiIndexByJDN: dayGanjiIndexByJDN,
    getTermKST: getTermKST, termText: termText,
    solarToLunar: solarToLunar, lunarToSolar: lunarToSolar, lunarMonthDays: lunarMonthDays, leapMonthOf: leapMonthOf,
    yearPillarOf: yearPillarOf, monthPillarOf: monthPillarOf, hourPillarOf: hourPillarOf, hourBranchIndex: hourBranchIndex,
    tenGodOf: tenGodOf, mainHiddenStem: mainHiddenStem, ganjiName: ganjiName, ganjiNameKo: ganjiNameKo,
    compute: compute, mod: mod, pad2: pad2
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
