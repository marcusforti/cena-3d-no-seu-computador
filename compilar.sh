clang++ -std=c++20 -O3 -march=native -ffast-math -fno-finite-math-only render.cpp -I/opt/homebrew/include -L/opt/homebrew/lib -lembree4 -lOpenImageDenoise -o render
