/*
 * Optional .exe wrapper for "Start IMS.cmd" (some people prefer an .exe icon).
 * All the logic lives in launcher.js; this just runs it in this console, so
 * closing the window stops IMS and shuts the database down cleanly.
 *
 * Build (MinGW):  gcc startIMS.c -o startIMS.exe
 */
#include <stdio.h>
#include <stdlib.h>
#include <windows.h>

int main(void) {
    char exeDir[MAX_PATH];
    DWORD len = GetModuleFileNameA(NULL, exeDir, MAX_PATH);
    if (len == 0 || len >= MAX_PATH) {
        printf("Could not find the IMS folder.\n");
        getchar();
        return 1;
    }
    /* strip the file name to get the folder */
    char *slash = strrchr(exeDir, '\\');
    if (slash) *slash = '\0';
    SetCurrentDirectoryA(exeDir);
    SetConsoleTitleA("IMS - keep this window open (close it to stop IMS)");

    int code = system("\"node\\node.exe\" launcher.js");
    if (code != 0) {
        printf("\nPress Enter to close...\n");
        getchar();
    }
    return code;
}
