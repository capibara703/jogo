using System;
using System.Collections.Generic;
using System.Drawing;
public static class InspectDirectional {
 public static string Run(string path){using(var b=new Bitmap(path)){int[] ys={65,190,310,395,515,645}, hs={112,100,90,100,120,110};string[] names={"goblin","skeleton","slime","spider","orc","ghost"};var output=new List<string>();
 for(int r=0;r<ys.Length;r++){int x0=138,y0=ys[r],w=b.Width-x0,h=hs[r],n=w*h;var bg=new bool[n];var fg=new bool[n];var seen=new bool[n];var q=new int[n];int head=0,tail=0;
 Func<int,bool> isBg=i=>{Color c=b.GetPixel(x0+i%w,y0+i/w);return c.R>205&&c.G>205&&c.B>205&&Math.Max(c.R,Math.Max(c.G,c.B))-Math.Min(c.R,Math.Min(c.G,c.B))<25;};
 Action<int> addBg=null;addBg=i=>{if(i>=0&&i<n&&!bg[i]&&isBg(i)){bg[i]=true;q[tail++]=i;}};
 for(int x=0;x<w;x++){addBg(x);addBg((h-1)*w+x);}for(int y=0;y<h;y++){addBg(y*w);addBg(y*w+w-1);}
 while(head<tail){int i=q[head++],x=i%w,y=i/w;if(x>0)addBg(i-1);if(x+1<w)addBg(i+1);if(y>0)addBg(i-w);if(y+1<h)addBg(i+w);}
 var comps=new List<string>();for(int i=0;i<n;i++)if(!bg[i]&&!seen[i]){head=0;tail=0;q[tail++]=i;seen[i]=true;int minX=w,maxX=0,minY=h,maxY=0,area=0;while(head<tail){int z=q[head++],x=z%w,y=z/w;area++;minX=Math.Min(minX,x);maxX=Math.Max(maxX,x);minY=Math.Min(minY,y);maxY=Math.Max(maxY,y);for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){if(dx==0&&dy==0)continue;int xx=x+dx,yy=y+dy,j=yy*w+xx;if(xx>=0&&xx<w&&yy>=0&&yy<h&&!bg[j]&&!seen[j]){seen[j]=true;q[tail++]=j;}}}if(area>30)comps.Add((minX+x0)+","+(minY+y0)+","+(maxX-minX+1)+","+(maxY-minY+1)+"/"+area);}
 comps.Sort((a,c)=>int.Parse(a.Split(',')[0]).CompareTo(int.Parse(c.Split(',')[0])));output.Add(names[r]+" count="+comps.Count+": "+string.Join(";",comps));}
 return string.Join("\n",output);}}
}
