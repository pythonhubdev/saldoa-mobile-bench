// touchplay: scripted touches for the benchmark, from adb shell, through a virtual touchscreen (Linux uinput,
// multi-touch protocol B). Android reads it like any touchscreen (InputReader -> InputDispatcher), with the kernel's
// event timestamps; the timing is kept on the phone. Run 4 on (METHODOLOGY-v3, amendment of 26 Dec 2026).
// (The phone's own touchscreen node is closed to adb by SELinux; /dev/uinput is open to the shell's uhid group.)
//
//   touchplay <screen w> <screen h>
//   then one script per line on stdin: "<id>;<step>;<step>..."; prints "done <id>" after each.
//   steps: tap X Y   |   swipe X1 Y1 X2 Y2 MS   |   swipes X1 Y1 X2 Y2 MS STEP_MS   |   sleep MS   (screen pixels, ms)
// Taps are held 40 ms. Swipes are straight lines at constant speed, one position every 4 ms (and the end point),
// then lifted. Prints "touchplay done" when finished.
#include <fcntl.h>
#include <linux/input.h>
#include <linux/uinput.h>
#include <sys/ioctl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

static int fd, id = 100;
static double sx, sy;

static void ev(int type, int code, int value) {
  struct input_event e; memset(&e, 0, sizeof e); e.type = type; e.code = code; e.value = value;
  if (write(fd, &e, sizeof e) != sizeof e) { perror("write"); exit(1); }
}
static void syn(void) { ev(EV_SYN, SYN_REPORT, 0); }
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec / 1e9; }
static void until(double t) {
  double d = t - now(); if (d <= 0) return;
  struct timespec s = { (time_t)d, (long)((d - (time_t)d) * 1e9) }; nanosleep(&s, NULL);
}
static void pos(double x, double y) { ev(EV_ABS, ABS_MT_POSITION_X, (int)(x * sx + 0.5)); ev(EV_ABS, ABS_MT_POSITION_Y, (int)(y * sy + 0.5)); }
#define MAXX 10799
#define MAXY 24039
static void absinfo(int code, int max) { struct uinput_abs_setup a; memset(&a, 0, sizeof a); a.code = code; a.absinfo.maximum = max; ioctl(fd, UI_ABS_SETUP, &a); }
static void down(double x, double y) {
  ev(EV_ABS, ABS_MT_SLOT, 0); ev(EV_ABS, ABS_MT_TRACKING_ID, id++); pos(x, y);
  ev(EV_ABS, ABS_MT_TOUCH_MAJOR, 6); ev(EV_KEY, BTN_TOUCH, 1); ev(EV_KEY, BTN_TOOL_FINGER, 1); syn();
}
static void up(void) { ev(EV_ABS, ABS_MT_TRACKING_ID, -1); ev(EV_KEY, BTN_TOUCH, 0); ev(EV_KEY, BTN_TOOL_FINGER, 0); syn(); }

static void play(char *script) {
  char *save = NULL;
  for (char *s = strtok_r(script, ";", &save); s; s = strtok_r(NULL, ";", &save)) {
    double a[6] = {0}; char k[16] = {0};
    int n = sscanf(s, " %15s %lf %lf %lf %lf %lf %lf", k, a, a + 1, a + 2, a + 3, a + 4, a + 5);
    if (n < 1) continue;
    if (!strcmp(k, "sleep")) until(now() + a[0] / 1000);
    else if (!strcmp(k, "tap")) { double t = now(); down(a[0], a[1]); until(t + 0.040); up(); }
    else if (!strcmp(k, "swipe") || !strcmp(k, "swipes")) {
      // swipes X1 Y1 X2 Y2 MS STEP_MS: the same stroke with another report interval (for input checks only)
      double t0 = now(), dur = a[4] / 1000, step = (!strcmp(k, "swipes") && a[5] > 0) ? a[5] / 1000 : 0.004; down(a[0], a[1]);
      for (int i = 1;; i++) {
        double t = i * step; if (t > dur) t = dur;
        until(t0 + t); pos(a[0] + (a[2] - a[0]) * t / dur, a[1] + (a[3] - a[1]) * t / dur); syn();
        if (t >= dur) break;
      }
      up();
    } else fprintf(stderr, "bad step: %s\n", s);
  }
}

int main(int argc, char **argv) {
  if (argc != 3) { fprintf(stderr, "usage: touchplay w h  (scripts on stdin)\n"); return 2; }
  fd = open("/dev/uinput", O_WRONLY | O_NONBLOCK); if (fd < 0) { perror("open /dev/uinput"); return 1; }
  sx = MAXX / (atof(argv[1]) - 1); sy = MAXY / (atof(argv[2]) - 1);
  ioctl(fd, UI_SET_EVBIT, EV_KEY); ioctl(fd, UI_SET_KEYBIT, BTN_TOUCH); ioctl(fd, UI_SET_KEYBIT, BTN_TOOL_FINGER);
  ioctl(fd, UI_SET_EVBIT, EV_ABS); ioctl(fd, UI_SET_PROPBIT, INPUT_PROP_DIRECT);
  int codes[] = {ABS_MT_SLOT, ABS_MT_TRACKING_ID, ABS_MT_POSITION_X, ABS_MT_POSITION_Y, ABS_MT_TOUCH_MAJOR};
  int maxes[] = {9, 65535, MAXX, MAXY, 31};
  for (int i = 0; i < 5; i++) { ioctl(fd, UI_SET_ABSBIT, codes[i]); absinfo(codes[i], maxes[i]); }
  struct uinput_setup us; memset(&us, 0, sizeof us); us.id.bustype = BUS_VIRTUAL; us.id.vendor = 0x5a1d; us.id.product = 0x0001;
  strcpy(us.name, "saldoa-bench-touch");
  if (ioctl(fd, UI_DEV_SETUP, &us) < 0 || ioctl(fd, UI_DEV_CREATE) < 0) { perror("uinput create"); return 1; }
  sleep(2);  // let Android add the device
  printf("ready\n"); fflush(stdout);
  char line[65536];
  while (fgets(line, sizeof line, stdin)) {
    line[strcspn(line, "\r\n")] = 0;
    char *semi = strchr(line, ';'); if (!semi) continue;
    *semi = 0; play(semi + 1); printf("done %s\n", line); fflush(stdout);
  }
  ioctl(fd, UI_DEV_DESTROY); close(fd);
  return 0;
}
