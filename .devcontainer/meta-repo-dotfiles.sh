# Sourced from ~/.bashrc and ~/.zshrc. META_REPO_DOTFILES is a colon-separated
# list of the dotfiles mounted from meta-repo.local.yaml; source each file.
# Plain POSIX string handling so it behaves the same in bash and zsh.
# VS Code's Git extension can set GIT_EDITOR to itself in integrated terminals,
# even with git.terminalGitEditor off (issue #3). The shell starts after VS Code
# sets the environment, so this wins. Personal dotfiles, sourced below, can
# override it.
export GIT_EDITOR="${EDITOR:-nano}"

# Source each personal dotfile. apply.sh lists them colon-separated, e.g.
#   META_REPO_DOTFILES=/home/vscode/.aliases:/home/vscode/git-workspace/dotfiles/aliases
# Each pass takes the text before the first `:` as the next file, then drops it
# from the list. No arrays, because bash and zsh index them differently.
_mr_rest=${META_REPO_DOTFILES:-}
while [ -n "$_mr_rest" ]; do
    _mr_file=${_mr_rest%%:*}
    case $_mr_rest in
        *:*) _mr_rest=${_mr_rest#*:} ;;
        *) _mr_rest= ;;
    esac
    [ -f "$_mr_file" ] && . "$_mr_file"
done
unset _mr_rest _mr_file
