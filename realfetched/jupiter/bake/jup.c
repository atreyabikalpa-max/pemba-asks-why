// Jupiter cloud map by fluid-like advection: jets + turbulence + vortices, tracers carried along.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define D2R 0.01745329252f
static int W,H; static float lon0,lon1,la0,la1; static int wrap;
static inline float fr(float x){return x-floorf(x);} static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline unsigned hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);} static inline float hf(int x,int y,int s){return (hs(x,y,s)&0xffffff)/16777215.0f;}
// value noise in degrees, periodic every 360 deg in x (per = cells round the planet)
static float vn(float x,float y,int per,int s){int i=floorf(x),j=floorf(y);float f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);int a=((i%per)+per)%per,b=(a+1)%per;return (hf(a,j,s)*(1-f)+hf(b,j,s)*f)*(1-g)+(hf(a,j+1,s)*(1-f)+hf(b,j+1,s)*f)*g;}
static float jet(float l){return 1.25f*expf(-(l/7.5f)*(l/7.5f))+0.62f*cosf(l*0.41f)*expf(-fabsf(l)/60)+0.25f*sinf(l*0.83f+1);}
typedef struct{float x,y,a,b,s;} Vx; static Vx V[]={{0,-22,10.5,6.2,1.0},{48,-33,3.4,2.5,.55},{66,-33.5,3.0,2.2,.5},{85,-33,3.2,2.4,.55},{-40,-33.5,2.8,2.1,.5},{-70,-33,3.1,2.3,.5},{120,-34,2.6,2,.45},{150,-32.5,3.1,2.3,.5},{-110,-33,2.7,2,.45},{35,16,3.6,1.7,-.5},{-52,15.5,4.0,1.8,-.5},{105,16.5,3.4,1.6,-.5},{-130,40,2.4,1.9,.4},{60,41,2.2,1.7,.4},{-15,40.5,2.5,1.9,.4},{14,-41,2,1.6,.4},{-28,-46,2,1.6,.4}}; 
#define NV (sizeof(V)/sizeof(V[0]))
static float samp(float*f,float x,float y){ if(wrap){x=fmodf(x,W);if(x<0)x+=W;}else x=cl(x,0,W-1.001f); y=cl(y,0,H-1.001f); int i=x,j=y;float u=x-i,v=y-j;int i2=i+1;if(i2>=W)i2=wrap?0:W-1;int j2=j+1<H?j+1:j;if(i>=W)i=W-1; return (f[j*W+i]*(1-u)+f[j*W+i2]*u)*(1-v)+(f[j2*W+i]*(1-u)+f[j2*W+i2]*u)*v;}
static float dl(float a){a=fmodf(a+540,360);if(a<0)a+=360;return a-180;}
int main(int c,char**v){W=atoi(v[1]);H=atoi(v[2]);lon0=atof(v[3]);lon1=atof(v[4]);la0=atof(v[5]);la1=atof(v[6]);int N=atoi(v[7]);wrap=(lon1-lon0)>359;
 size_t n=(size_t)W*H;float*vx=malloc(n*4),*vy=malloc(n*4),*q=malloc(n*4),*q2=malloc(n*4),*t=malloc(n*4),*t2=malloc(n*4),*m=malloc(n*4),*m2=malloc(n*4),*psi=malloc(n*4),*nz=malloc(n*4);
 float sx=W/(lon1-lon0),sy=H/(la1-la0);
 #define LON(i) (lon0+(i+.5f)/sx)
 #define LAT(j) (la1-(j+.5f)/sy)
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float x=LON(i),y=LAT(j);size_t k=(size_t)j*W+i;q[k]=y;m[k]=0;float a=0,w=.5;for(int o=0;o<6;o++){int p=90<<o;a+=w*vn(x*p/360,y*p/360*1.6f,p,40+o);w*=.72f;}nz[k]=a/1.35f;t[k]=nz[k];}
 for(int it=0;it<N;it++){ if(it%40==0){int e=it/40;
  #pragma omp parallel for
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){float x=LON(i),y=LAT(j);float sh=0.35f+0.65f*ss(.1f,.5f,fabsf(jet(y+1.2f)-jet(y-1.2f)))+.5f*ss(35,60,fabsf(y));
    float P=0; float am[6]={3.6f,2.1f,1.05f,.46f,.20f,.09f};for(int o=0;o<6;o++){int p=36<<o;P+=am[o]*sh*(vn(x*p/360+e*.31f,y*p/360*1.25f+e*.17f*o,p,7+o+100*(e/3))-.5f);}
    float wk=dl(x+16); wk=expf(-(wk/13)*(wk/13))*expf(-powf((y+17)/6,2)); P*=1+2.2f*wk; float d=1; for(int z=0;z<NV;z++){float ax=dl(x-V[z].x)/V[z].a,ay=(y-V[z].y)/V[z].b,r=ax*ax+ay*ay;d*=1-.86f*expf(-r*r*.6f);P*=1-.75f*expf(-r*r*1.2f);} (void)d; psi[(size_t)j*W+i]=P;}
  #pragma omp parallel for
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){size_t k=(size_t)j*W+i;int il=i?i-1:(wrap?W-1:0),ir=i<W-1?i+1:(wrap?0:W-1),ju=j?j-1:0,jd=j<H-1?j+1:j;float x=LON(i),y=LAT(j);
    float u=(psi[(size_t)ju*W+i]-psi[(size_t)jd*W+i])*sy*.5f,w=-(psi[(size_t)j*W+ir]-psi[(size_t)j*W+il])*sx*.5f; float J=jet(y),ux=0,uy=0; for(int z=0;z<NV;z++){float ax=dl(x-V[z].x),ay=y-V[z].y,ex=ax/V[z].a,ey=ay/V[z].b,r=sqrtf(ex*ex+ey*ey);float g=r*expf(1-r*r)*.0f+ (r<1?powf(r,1.4f):expf(-(r-1)*(r-1)*9.0f));float in=1-ss(1.0f,1.55f,r);J*=1-in; if(r>1e-3){float S=V[z].s*2.1f*g/r;ux+=-ey*S*(V[z].a/V[z].b)*.8f*1.0f;uy+=ex*S*(V[z].b/V[z].a)*1.25f;}
        if(z==0){float o=expf(-powf((r-1.35f)/.28f,2));ux+=-o*ey/r*1.3f;uy+=o*ex/r*.8f;} }
    vx[k]=(J+u*1.0f+ux);vy[k]=(w+uy);} }
  float dt=.12f;
  #pragma omp parallel for schedule(static)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){size_t k=(size_t)j*W+i;float X=i-vx[k]*dt*sx*.5f,Y=j+vy[k]*dt*sy*.5f;float ax=samp(vx,X,Y),ay=samp(vy,X,Y);X=i-ax*dt*sx;Y=j+ay*dt*sy;float y=LAT(j),x=LON(i);
    q2[k]=samp(q,X,Y);q2[k]+=.0035f*(y-q2[k]);t2[k]=samp(t,X,Y);t2[k]+=.045f*(nz[k]-t2[k])*(it<N-12);float ex=dl(x-V[0].x)/V[0].a,ey=(y-V[0].y)/V[0].b,r=sqrtf(ex*ex+ey*ey);m2[k]=samp(m,X,Y);m2[k]+=(r<.8f?.05f:.012f)*((r<.92f)-m2[k]);}
  float*z=q;q=q2;q2=z;z=t;t=t2;t2=z;z=m;m=m2;m2=z; if(it%50==0){fprintf(stderr,"%d ",it);} }
 // colour
 static const float S[][4]={{-90,86,96,112},{-68,104,106,112},{-56,150,132,116},{-48,120,98,84},{-43,196,172,144},{-38,160,118,86},{-33.5,226,208,182},{-29,178,124,82},{-26.5,240,226,202},{-20,232,206,170},{-17,170,92,48},{-12,138,66,34},{-8,186,112,62},{-5.5,238,214,176},{0,250,238,214},{4.5,240,210,164},{7,196,120,64},{11,150,72,36},{16,176,96,52},{19,236,208,166},{24,246,230,204},{28,206,156,112},{32,232,206,172},{37,176,130,98},{42,214,188,160},{48,150,124,108},{56,166,150,138},{66,112,112,118},{90,82,92,108}}; int ns=sizeof(S)/sizeof(S[0]);
 unsigned char*o=malloc(n*3),*hh=malloc(n);
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){size_t k=(size_t)j*W+i;float x=LON(i),y=LAT(j);float a=t[k]-.5f,Q=cl(q[k]+a*2.6f,-89.9f,89.9f);int s=0;while(s<ns-2&&S[s+1][0]<Q)s++;float f=ss(0,1,(Q-S[s][0])/(S[s+1][0]-S[s][0]));float C[3];for(int z=0;z<3;z++)C[z]=S[s][z+1]*(1-f)+S[s+1][z+1]*f;
   float R[3]={206,82,40};R[0]+=a*120;R[1]+=a*150;R[2]+=a*110; float ex=dl(x-V[0].x)/V[0].a,ey=(y-V[0].y)/V[0].b,r=sqrtf(ex*ex+ey*ey);float th=atan2f(ey,ex),sp=0;{float w=.5f,tw=th/6.2831853f+.5f;for(int b=0;b<4;b++){int p=5<<b;sp+=w*(vn((tw+r*1.35f+.10f*a)*p,r*11*(1<<b)+b*7,p,900+b)-.5f);w*=.62f;}} float iv=ss(1.5f,.9f,r);a=a*(1-.55f*iv)+sp*.95f*iv; float M=ss(.18f,.75f,m[k]+a*.55f); float cr=ss(.85f,.0f,r);R[0]=214-46*cr+a*150;R[1]=98-52*cr+a*230;R[2]=58-34*cr+a*190; float hal=expf(-powf((r-1.13f)/.12f,2))*.62f*(.7f+a);for(int z=0;z<3;z++){C[z]=C[z]*(1-hal)+(float[]){244,222,190}[z]*hal;C[z]=C[z]*(1-M)+R[z]*M;}
   for(int z=1;z<NV;z++){float ax=dl(x-V[z].x)/V[z].a,ay=(y-V[z].y)/V[z].b,rr=ax*ax+ay*ay;float w=expf(-rr*rr*1.6f)*.8f;for(int b=0;b<3;b++)C[b]=C[b]*(1-w)+(V[z].s>0?(float[]){250,242,228}[b]:(float[]){104,48,26}[b])*w;}
   float g=.80f+1.15f*(a+.16f);g=cl(g,.38f,1.30f);for(int z=0;z<3;z++)o[k*3+z]=cl(C[z]*g,0,255);hh[k]=cl((a+.5f)*200+((C[0]+C[1]+C[2])/765)*55,0,255);}
 char nm[256];sprintf(nm,"%s.ppm",v[8]);FILE*F=fopen(nm,"wb");fprintf(F,"P6\n%d %d\n255\n",W,H);fwrite(o,3,n,F);fclose(F);sprintf(nm,"%s_h.pgm",v[8]);F=fopen(nm,"wb");fprintf(F,"P5\n%d %d\n255\n",W,H);fwrite(hh,1,n,F);fclose(F);return 0;}
