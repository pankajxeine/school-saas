cmake_minimum_required(VERSION 3.14)
project(auth_server_flutter LANGUAGES CXX)

set(BINARY_NAME "auth_server_flutter")
cmake_policy(SET CMP0063 NEW)
set(CMAKE_INSTALL_PREFIX "$<TARGET_FILE_DIR:${BINARY_NAME}>" CACHE PATH "..." FORCE)
add_definitions(-DUNICODE -D_UNICODE)

include_directories("${CMAKE_SOURCE_DIR}")
add_executable(${BINARY_NAME} WIN32 "runner/main.cpp")
target_compile_features(${BINARY_NAME} PUBLIC cxx_std_17)
