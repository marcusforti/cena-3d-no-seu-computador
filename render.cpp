// Path tracer em C++: Embree cruza raio com triângulo, OIDN limpa o ruído. Tudo no processador.
#include <embree4/rtcore.h>
#include <OpenImageDenoise/oidn.hpp>
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <string>
#include <thread>
#include <vector>
struct V { float x=0,y=0,z=0; V(){} V(float a):x(a),y(a),z(a){} V(float a,float b,float c):x(a),y(b),z(c){} };
static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};} static V operator/(V a,float b){return a*V(1/b);}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static float len(V a){return std::sqrt(dot(a,a));} static V norm(V a){return a/std::max(len(a),1e-20f);} static float lum(V a){return .2126f*a.x+.7152f*a.y+.0722f*a.z;}
static V mix(V a,V b,float t){return a*V(1-t)+b*V(t);} static float sat(float x){return std::min(1.f,std::max(0.f,x));}
struct Rng{ uint64_t s; float operator()(){ s=s*6364136223846793005ULL+1442695040888963407ULL; uint32_t x=uint32_t(((s>>18)^s)>>27),r=uint32_t(s>>59); x=(x>>r)|(x<<((-r)&31)); return std::min(x*2.3283064e-10f,.9999999f);} };
struct Geo{ int nv,nt; std::vector<V> p,n; std::vector<int> ix; }; struct Mat{ V cor; float rough,metal; V emi; }; struct Obj{int g,m;};
static void onb(V n,V&t,V&b){ float s=std::copysign(1.f,n.z),a=-1/(s+n.z),c=n.x*n.y*a; t={1+s*n.x*n.x*a,s*c,-s*n.x}; b={c,s+n.y*n.y*a,-n.y}; }
int nT=std::max(1u,std::thread::hardware_concurrency()-2);
template<class F> void paralelo(int n,F f){ std::atomic<int> k{0}; std::vector<std::thread> v; for(int i=0;i<nT;i++) v.emplace_back([&]{ for(int j;(j=k++)<n;) f(j); }); for(auto&t:v) t.join(); }
static V aces(V c){ c=c*V(1/.6f); V a(.59719f*c.x+.35458f*c.y+.04823f*c.z,.07600f*c.x+.90834f*c.y+.01566f*c.z,.02840f*c.x+.13383f*c.y+.83777f*c.z);
 auto f=[](float v){return (v*(v+.0245786f)-.000090537f)/(v*(.983729f*v+.4329510f)+.238081f);}; a={f(a.x),f(a.y),f(a.z)};
 return {sat(1.60475f*a.x-.53108f*a.y-.07367f*a.z),sat(-.10208f*a.x+1.10813f*a.y-.00605f*a.z),sat(-.00327f*a.x-.07276f*a.y+1.07602f*a.z)}; }
static V ceu(V d){ float t=sat((d.y+.02f)/.42f); return mix(V(.105f,.085f,.25f),V(.012f,.018f,.075f),std::sqrt(t)); }
int main(int c,char**v){ // render cena.bin saida W H spp quadroA quadroB passo
 FILE*f=fopen(v[1],"rb"); if(!f) return 1; std::string dir=v[2]; int W=atoi(v[3]),H=atoi(v[4]),spp=atoi(v[5]),A=atoi(v[6]),B=atoi(v[7]),P=atoi(v[8]);
 auto rd=[&](void*p,size_t n){ if(fread(p,1,n,f)!=n){fprintf(stderr,"cena.bin incompleto\n");exit(1);} };
 int h[4]; rd(h,16); float cam[14]; rd(cam,56); std::vector<Geo> G(h[0]); for(auto&g:G){ rd(&g.nv,4); rd(&g.nt,4); g.p.resize(g.nv); g.n.resize(g.nv); g.ix.resize(g.nt*3); rd(g.p.data(),12*g.nv); rd(g.n.data(),12*g.nv); rd(g.ix.data(),12*g.nt);} 
 std::vector<Mat> M(h[1]); for(auto&m:M) rd(&m,32); std::vector<Obj> O(h[2]); for(auto&o:O) rd(&o,8);
 std::vector<float> Q((size_t)h[3]*(h[1]+17*h[2])); rd(Q.data(),Q.size()*4); fclose(f);
 V cp(cam[0],cam[1],cam[2]),fw=norm(V(cam[3],cam[4],cam[5])-cp),rt=norm(cross(fw,V(0,1,0))),up=cross(rt,fw); float th=std::tan(cam[6]*float(M_PI)/360); V sol=norm(V(cam[7],cam[8],cam[9])),solCor=V(cam[10],cam[11],cam[12])*V(cam[13]); V st,sb; onb(sol,st,sb);
 RTCDevice dev=rtcNewDevice(nullptr); auto od=oidn::newDevice(oidn::DeviceType::CPU); od.commit();
 oidn::BufferRef bc=od.newBuffer(size_t(W)*H*12),ba=od.newBuffer(size_t(W)*H*12),bn=od.newBuffer(size_t(W)*H*12),bo=od.newBuffer(size_t(W)*H*12);
 auto fil=od.newFilter("RT"); fil.setImage("color",bc,oidn::Format::Float3,W,H); fil.setImage("albedo",ba,oidn::Format::Float3,W,H); fil.setImage("normal",bn,oidn::Format::Float3,W,H); fil.setImage("output",bo,oidn::Format::Float3,W,H); fil.set("hdr",true); fil.commit();
 for(int q=A;q<B;q+=P){ auto t0=std::chrono::steady_clock::now(); const float*F=&Q[(size_t)q*(h[1]+17*h[2])]; std::vector<V> E(M.size()); for(size_t i=0;i<M.size();i++) E[i]=M[i].emi*V(F[i]);
  RTCScene sc=rtcNewScene(dev); std::vector<int> id; std::vector<std::vector<V>> NN; struct Luz{V a,e1,e2,n,L;float area;}; std::vector<Luz> luz; std::vector<float> cdf; std::vector<char> amostrada; float soma=0;
  for(int i=0;i<h[2];i++){ const float*m=F+h[1]+17*i; if(m[0]<.5f) continue; m++; auto&g=G[O[i].g]; RTCGeometry rg=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE); V*p=(V*)rtcSetNewGeometryBuffer(rg,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,g.nv); int*ix=(int*)rtcSetNewGeometryBuffer(rg,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,g.nt); memcpy(ix,g.ix.data(),12*g.nt);
   V c0(m[0],m[1],m[2]),c1(m[4],m[5],m[6]),c2(m[8],m[9],m[10]),tr(m[12],m[13],m[14]); V k0=cross(c1,c2),k1=cross(c2,c0),k2=cross(c0,c1); if(dot(c0,k0)<0){k0=V(0)-k0;k1=V(0)-k1;k2=V(0)-k2;} std::vector<V> n(g.nv);
   for(int j=0;j<g.nv;j++){ V a=g.p[j]; p[j]=c0*V(a.x)+c1*V(a.y)+c2*V(a.z)+tr; a=g.n[j]; n[j]=norm(k0*V(a.x)+k1*V(a.y)+k2*V(a.z)); }
   bool am=lum(E[O[i].m])>.02f && tr.z>-10; if(am) for(int j=0;j<g.nt;j++){ V a=p[ix[j*3]],b=p[ix[j*3+1]]-a,d=p[ix[j*3+2]]-a,x=cross(b,d); float ar=len(x)*.5f; if(ar<1e-9f) continue; luz.push_back({a,b,d,x/(2*ar),E[O[i].m],ar}); soma+=ar*std::pow(lum(E[O[i].m]),.8f); cdf.push_back(soma); }
   rtcCommitGeometry(rg); rtcAttachGeometry(sc,rg); rtcReleaseGeometry(rg); id.push_back(i); NN.push_back(std::move(n)); amostrada.push_back(am); }
  rtcCommitScene(sc); V*C=(V*)bc.getData(),*Al=(V*)ba.getData(),*No=(V*)bn.getData();
  auto oculto=[&](V o,V d,float t){ RTCRay r; r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tnear=1e-4f;r.tfar=t;r.time=0;r.mask=-1;r.flags=0; rtcOccluded1(sc,&r); return r.tfar<0; };
  paralelo(H,[&](int y){ for(int x=0;x<W;x++){ Rng R{(uint64_t(q)*7919+1)*0x9E3779B97F4A7C15ULL^(uint64_t(y)*W+x)*0xD1B54A32D192ED03ULL}; R();R(); V som,al,nn; for(int s=0;s<spp;s++){
    float px=(x+R())/W*2-1,py=1-(y+R())/H*2; V o=cp,d=norm(fw+rt*V(px*th*W/H)+up*V(py*th)),T(1),L(0); bool conta=true;
    for(int b=0;b<6;b++){ RTCRayHit r; r.ray.org_x=o.x;r.ray.org_y=o.y;r.ray.org_z=o.z;r.ray.dir_x=d.x;r.ray.dir_y=d.y;r.ray.dir_z=d.z;r.ray.tnear=b?1e-4f:0;r.ray.tfar=1e9;r.ray.time=0;r.ray.mask=-1;r.ray.flags=0;r.hit.geomID=RTC_INVALID_GEOMETRY_ID;r.hit.instID[0]=RTC_INVALID_GEOMETRY_ID; rtcIntersect1(sc,&r);
      if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID){ V k=ceu(d); L=L+T*k*V(b?1.6f:1); if(!b){al=al+k;} break; }
      int e=r.hit.geomID; const Obj&ob=O[id[e]]; const Mat&m=M[ob.m]; const int*ix=&G[ob.g].ix[r.hit.primID*3]; auto&N=NN[e]; float u=r.hit.u,w=r.hit.v; V n=norm(N[ix[0]]*V(1-u-w)+N[ix[1]]*V(u)+N[ix[2]]*V(w)),ng=norm(V(r.hit.Ng_x,r.hit.Ng_y,r.hit.Ng_z)); if(dot(ng,d)>0) ng=V(0)-ng; if(dot(n,ng)<0) n=V(0)-n; V p=o+d*V(r.ray.tfar);
      if(!b){ al=al+m.cor*V(1)+V(std::min(1.f,lum(E[ob.m]))); nn=nn+n; }
      V em=E[ob.m]; if(lum(em)>0 && (conta||!amostrada[e])) { V k=T*em; float z=lum(k); if(b&&z>6) k=k*V(6/z); L=L+k; }
      if(lum(em)>4) break;
      V o2=p+ng*V(2e-4f); float cs=sat(-dot(d,n)),fr=std::pow(1-cs,5.f); V F0=mix(V(.04f),m.cor,m.metal),Fs=F0+(V(1)-F0)*V(fr*(1-m.rough*.8f)); float ps=m.metal>.5f?1:std::min(.9f,std::max(.06f,lum(Fs)));
      if(R()<ps){ float a=m.rough*m.rough,u1=R(),u2=R()*6.2831853f,ct=std::sqrt((1-u1)/(1+(a*a-1)*u1)),si=std::sqrt(std::max(0.f,1-ct*ct)); V t,bb; onb(n,t,bb); V hh=norm(t*V(si*std::cos(u2))+bb*V(si*std::sin(u2))+n*V(ct)); d=norm(d-hh*V(2*dot(d,hh))); if(dot(d,ng)<=0) break; T=T*Fs/ps; conta=true; }
      else { V kd=m.cor*(V(1)-Fs)*V((1-m.metal)/(1-ps)); auto junta=[&](V k){ k=k*T*kd; float z=lum(k); if(z>8) k=k*V(8/z); L=L+k; };
        { float a=R()*6.2831853f,rr=std::sqrt(R())*.035f; V l=norm(sol+st*V(rr*std::cos(a))+sb*V(rr*std::sin(a))); float g=dot(n,l); if(g>0&&dot(ng,l)>0&&!oculto(o2,l,1e9)) junta(solCor*V(g)); }
        if(soma>0) for(int k=0;k<2;k++){ float xi=R()*soma; size_t i=std::min<size_t>(std::upper_bound(cdf.begin(),cdf.end(),xi)-cdf.begin(),cdf.size()-1); auto&z=luz[i]; float pr=(cdf[i]-(i?cdf[i-1]:0))/soma,a=std::sqrt(R()),bq=R(); V l=z.a+z.e1*V(a*(1-bq))+z.e2*V(a*bq)-p; float d2=dot(l,l),dd=std::sqrt(d2); l=l/dd; float g1=dot(n,l),g2=-dot(z.n,l); if(g1>0&&g2>0&&dot(ng,l)>0&&!oculto(o2,l,dd*.999f-3e-4f)) junta(z.L*V(g1*g2*z.area/(d2*pr*float(M_PI)*2))); }
        float a=R()*6.2831853f,u1=R(),rr=std::sqrt(u1); V t,bb; onb(n,t,bb); d=norm(t*V(rr*std::cos(a))+bb*V(rr*std::sin(a))+n*V(std::sqrt(1-u1))); if(dot(d,ng)<=0) break; T=T*kd; conta=false; }
      o=o2; if(b>2){ float z=std::min(.95f,std::max({T.x,T.y,T.z})); if(R()>z) break; T=T/z; } }
    if(std::isfinite(lum(L))) som=som+L; }
   int i=y*W+x; C[i]=som/spp; Al[i]=al/spp; Al[i]={sat(Al[i].x),sat(Al[i].y),sat(Al[i].z)}; No[i]=nn/spp; } });
  rtcReleaseScene(sc); auto t1=std::chrono::steady_clock::now(); fil.execute(); const char*er; if(od.getError(er)!=oidn::Error::None) fprintf(stderr,"OIDN: %s\n",er);
  V*D=(V*)bo.getData(); std::vector<V> br(W*H); // halo da luz forte, em 3 larguras
  for(int k=0;k<3;k++){ int R0=std::max(1,int(H*(k==0?.004f:k==1?.012f:.035f))); std::vector<V> a(W*H),b(W*H); for(int i=0;i<W*H;i++){ float z=lum(D[i]); a[i]=D[i]*V(std::min(z,6.f)/std::max(z,1e-4f)*sat((z-1)/.6f)); }
   std::vector<float> g(2*R0+1); float sg=0; for(int i=-R0;i<=R0;i++) sg+=g[i+R0]=std::exp(-4.5f*i*i/float(R0*R0)); 
   paralelo(H,[&](int y){for(int x=0;x<W;x++){V s;for(int i=-R0;i<=R0;i++) s=s+a[y*W+std::clamp(x+i,0,W-1)]*V(g[i+R0]/sg);b[y*W+x]=s;}}); paralelo(H,[&](int y){for(int x=0;x<W;x++){V s;for(int i=-R0;i<=R0;i++) s=s+b[std::clamp(y+i,0,H-1)*W+x]*V(g[i+R0]/sg);br[y*W+x]=br[y*W+x]+s*V(.16f);}}); }
  std::vector<unsigned char> im(W*H*3); for(int i=0;i<W*H;i++){ V k=aces((D[i]+br[i])*V(1.15f)); auto g=[](float x){return (unsigned char)(255*(x<=.0031308f?12.92f*x:1.055f*std::pow(x,1/2.4f)-.055f)+.5f);}; im[i*3]=g(k.x);im[i*3+1]=g(k.y);im[i*3+2]=g(k.z); }
  char nome[600]; snprintf(nome,600,"%s/%04d.ppm",dir.c_str(),q); FILE*z=fopen(nome,"wb"); if(!z){perror(nome);return 1;} fprintf(z,"P6\n%d %d\n255\n",W,H); fwrite(im.data(),1,im.size(),z); fclose(z);
  auto t2=std::chrono::steady_clock::now(); auto ms=[](auto a){return (double)std::chrono::duration_cast<std::chrono::milliseconds>(a).count()/1000;}; printf("%d %.2f %.2f\n",q,ms(t1-t0),ms(t2-t1)); fflush(stdout); }
}
