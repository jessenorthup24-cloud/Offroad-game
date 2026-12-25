cd /tmp/ch; for c in "$@"; do python3 build.py $c 2>&1 | grep -v Warning | tail -2; done; python3 raw.py "$@" && node --no-warnings pack.mjs "$@"
