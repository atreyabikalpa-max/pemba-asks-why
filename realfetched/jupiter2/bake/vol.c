// tileable 3D cloud noise 128^3: billowy base (perlin fbm carved by worley) in R, fine worley in G
#include <stdio.h>
#include <math.h>
#include <stdlib.h>
#define N 128
static unsigned h(int x,int y,int z,int s){unsigned a=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;a=(a^(a>>13))*1103515245u;a^=a>>16;a*=2654435761u;return a^(a>>15);}static float f(int x,int y,int z,int s){return (h(x,y,z,s)&0xffff)/65535.f;}
static int m(int a,int p){return ((a%p)+p)%p;}
static float gr(int x,int y,int z,int p,int s,float dx,float dy,float dz){x=m(x,p);y=m(y,p);z=m(z,p);float a=f(x,y,z,s)*6.2832f,c=f(x,y,z,s+9)*2-1,r=sqrtf(1-c*c);return cosf(a)*r*dx+sinf(a)*r*dy+c*dz;}
static float q(float t){return t*t*t*(t*(t*6-15)+10);}static float L(float a,float b,float t){return a+(b-a)*t;}
static float per(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;float u=q(x),v=q(y),w=q(z);return L(L(L(gr(i,j,k,p,s,x,y,z),gr(i+1,j,k,p,s,x-1,y,z),u),L(gr(i,j+1,k,p,s,x,y-1,z),gr(i+1,j+1,k,p,s,x-1,y-1,z),u),v),L(L(gr(i,j,k+1,p,s,x,y,z-1),gr(i+1,j,k+1,p,s,x-1,y,z-1),u),L(gr(i,j+1,k+1,p,s,x,y-1,z-1),gr(i+1,j+1,k+1,p,s,x-1,y-1,z-1),u),v),w);}
static float wo(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float d=9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){int X=m(i+a,p),Y=m(j+b,p),Z=m(k+c,p);float ex=i+a+f(X,Y,Z,s)-x,ey=j+b+f(X,Y,Z,s+1)-y,ez=k+c+f(X,Y,Z,s+2)-z,e=ex*ex+ey*ey+ez*ez;if(e<d)d=e;}return 1-fminf(1,sqrtf(d));}
int main(){unsigned char*o=malloc(N*N*N*2);
#pragma omp parallel for
for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(i+.5f)/N,y=(j+.5f)/N,z=(k+.5f)/N;float P=0,w=.5f;for(int a=0;a<4;a++){int p=4<<a;P+=w*per(x*p,y*p,z*p,p,11+a*20);w*=.5f;}P=P*1.15f+.5f;float W=.625f*wo(x*4,y*4,z*4,4,100)+.25f*wo(x*8,y*8,z*8,8,130)+.125f*wo(x*16,y*16,z*16,16,160);float b=P*.55f+W*.62f;b=(b-.28f)/.62f;float D=.55f*wo(x*8,y*8,z*8,8,200)+.30f*wo(x*16,y*16,z*16,16,230)+.15f*wo(x*32,y*32,z*32,32,260);size_t n=((size_t)k*N*N+j*N+i)*2;o[n]=fminf(255,fmaxf(0,b*255));o[n+1]=fminf(255,fmaxf(0,D*255));}
FILE*F=fopen("/home/claude/ju/assets/vol.bin","wb");fwrite(o,1,N*N*N*2,F);fclose(F);double a=0;for(int i=0;i<N*N*N;i++)a+=o[2*i];printf("mean %f\n",a/N/N/N);}
