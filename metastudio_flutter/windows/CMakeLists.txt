cmake_minimum_required(VERSION 3.14)
project(metastudio_flutter LANGUAGES CXX)

set(BINARY_NAME "metastudio_flutter")

cmake_policy(SET CMP0063 NEW)
set(CMAKE_INSTALL_RPATH "$ORIGIN/lib")

if(FLUTTER_TARGET_PLATFORM_SYSROOT)
  set(CMAKE_SYSROOT ${FLUTTER_TARGET_PLATFORM_SYSROOT})
endif()

include(flutter/generated_plugins.cmake)
add_subdirectory(flutter)
add_subdirectory(runner)
