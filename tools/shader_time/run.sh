# run.sh url seconds
cd /tmp/el; pkill -9 -f electron.exe; rm -f log.txt; timeout $2 env -i HOME=/root USER=root PATH=/usr/bin:/bin DISPLAY=:9 WINEDEBUG=${WD:--all} WINEDLLOVERRIDES="mscoree,mshtml=;d3dcompiler_47=n" LIBGL_ALWAYS_SOFTWARE=1 MESA_GL_VERSION_OVERRIDE=4.5 TURL="$1" /usr/lib/wine/wine64 app/electron.exe 'Z:\tmp\el\t' > out.txt 2>&1; /usr/lib/wine/wineserver64 -k 2>/dev/null; cat log.txt; tail -${3:-6} out.txt
pkill -9 -f electron.exe; true
