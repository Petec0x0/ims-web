#include <stdio.h>
#include <stdlib.h>
#include <windows.h>
#include <direct.h>
#include <string.h>

void create_dir_if_not_exists(const char* dir) {
    if (_mkdir(dir) == 0) {
        printf("Created directory: %s\n", dir);
    } else {
        printf("Directory already exists or ready: %s\n", dir);
    }
}

void create_file_with_content(const char* filepath, const char* content) {
    FILE *file = fopen(filepath, "r");
    if (file) {
        printf("File %s already exists. Skipping.\n", filepath);
        fclose(file);
    } else {
        file = fopen(filepath, "w");
        if (file) {
            fprintf(file, "%s", content);
            fclose(file);
            printf("Created file %s\n", filepath);
        } else {
            printf("Failed to create file %s\n", filepath);
        }
    }
}

int main() {
    printf("Starting IMS-Web Setup...\n");
    printf("===========================\n");

    // Create database directory for MongoDB
    create_dir_if_not_exists("db_data");
    
    // Initialize environment variables for the server
    create_file_with_content("server/.env", "DB_HOST=mongodb://127.0.0.1:27017/ims\nJWT_SECRET=super_secret_pos_key_12345\n");

    printf("===========================\n");
    printf("Setup is complete! You can now run startIMS.exe\n");
    printf("Press Enter to exit...\n");
    getchar();

    return 0;
}
