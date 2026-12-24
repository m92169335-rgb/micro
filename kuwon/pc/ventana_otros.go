//go:build !windows

package main

import (
	"errors"
	"os/exec"
)

func ventana(string) (*exec.Cmd, error) { return nil, errors.New("KUWON es un programa para Windows.") }
func avisa(t string)                    { println(t) }
